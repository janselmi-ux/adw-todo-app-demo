# frozen_string_literal: true

require_relative "../../../test_helper"

class RecoverPipelineTest < Minitest::Test
  include TestFactories

  def setup
    @issue_number = "42"
    @adw_id = "recov123"
    @logger = build_logger
    @tracker = build_tracker(status: "testing", branch_name: "feature/test-42")
  end

  # ---------------------------------------------------------------------------
  # Actor selection based on resume_from
  # ---------------------------------------------------------------------------

  def test_recoverable_statuses_are_defined
    expected = %w[implementing testing reviewing reviewing_issue documenting committing creating_pr]
    assert_equal expected, Adw::Workflows::RecoverPipeline::RECOVERABLE_STATUSES
  end

  def test_implementing_resumes_from_testing_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["implementing"]
    assert_equal Adw::Actors::TestWithResolution, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 8, actors.length
  end

  def test_testing_resumes_from_testing_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["testing"]
    assert_equal Adw::Actors::TestWithResolution, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
  end

  def test_reviewing_resumes_from_review_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["reviewing"]
    assert_equal Adw::Actors::ReviewCode, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 6, actors.length
  end

  def test_reviewing_issue_resumes_from_docs_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["reviewing_issue"]
    assert_equal Adw::Actors::GenerateDocs, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 4, actors.length
  end

  def test_documenting_resumes_from_commit_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["documenting"]
    assert_equal Adw::Actors::CommitChanges, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 3, actors.length
  end

  def test_committing_resumes_from_commit_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["committing"]
    assert_equal Adw::Actors::CommitChanges, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 3, actors.length
  end

  def test_creating_pr_resumes_from_pr_onward
    actors = Adw::Workflows::RecoverPipeline::RESUME_SEQUENCES["creating_pr"]
    assert_equal Adw::Actors::CreatePullRequest, actors.first
    assert_equal Adw::Actors::MarkDone, actors.last
    assert_equal 2, actors.length
  end

  # ---------------------------------------------------------------------------
  # Error cases
  # ---------------------------------------------------------------------------

  def test_fails_when_no_tracker_found
    Adw::Tracker.stubs(:load).with(@issue_number).returns(nil)

    result = Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "testing"
    )

    refute result.success?
    assert_match(/No tracker found/, result.error)
  end

  def test_fails_when_resume_from_is_invalid
    Adw::Tracker.stubs(:load).with(@issue_number).returns(@tracker)

    result = Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "classifying"
    )

    refute result.success?
    assert_match(/Cannot recover from status/, result.error)
  end

  def test_fails_when_checkout_fails
    Adw::Tracker.stubs(:load).with(@issue_number).returns(@tracker)
    Adw::Tracker.stubs(:update)
    Adw::Tracker.stubs(:save)

    fetch_result = stub(success?: true, error: nil)
    Adw::Actors::FetchIssue.stubs(:result).returns(fetch_result)

    checkout_result = stub(success?: false, error: "git checkout failed: branch not found")
    Adw::Actors::CheckoutBranch.stubs(:result).returns(checkout_result)

    result = Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "testing"
    )

    refute result.success?
    assert_match(/CheckoutBranch failed/, result.error)
  end

  # ---------------------------------------------------------------------------
  # Successful recovery
  # ---------------------------------------------------------------------------

  def test_successful_recovery_from_creating_pr
    Adw::Tracker.stubs(:load).with(@issue_number).returns(@tracker)
    Adw::Tracker.stubs(:update)
    Adw::Tracker.stubs(:save)

    fetch_result = stub(success?: true, error: nil)
    Adw::Actors::FetchIssue.stubs(:result).returns(fetch_result)

    checkout_result = stub(success?: true, error: nil)
    Adw::Actors::CheckoutBranch.stubs(:result).returns(checkout_result)

    # creating_pr has 2 actors: CreatePullRequest, MarkDone
    pr_result = stub(success?: true, error: nil, tracker: @tracker)
    pr_result.stubs(:respond_to?).with(:tracker).returns(true)
    Adw::Actors::CreatePullRequest.stubs(:result).returns(pr_result)

    done_result = stub(success?: true, error: nil, tracker: @tracker)
    done_result.stubs(:respond_to?).with(:tracker).returns(true)
    Adw::Actors::MarkDone.stubs(:result).returns(done_result)

    result = Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "creating_pr"
    )

    assert result.success?
  end

  def test_recovery_updates_tracker_with_new_adw_id
    Adw::Tracker.stubs(:load).with(@issue_number).returns(@tracker)
    Adw::Tracker.stubs(:save)

    # Verify tracker.update is called with the resume_from status
    Adw::Tracker.expects(:update).with(
      has_entry(adw_id: @adw_id),
      @issue_number,
      "creating_pr",
      @logger
    )

    fetch_result = stub(success?: true, error: nil)
    Adw::Actors::FetchIssue.stubs(:result).returns(fetch_result)

    checkout_result = stub(success?: true, error: nil)
    Adw::Actors::CheckoutBranch.stubs(:result).returns(checkout_result)

    pr_result = stub(success?: true, error: nil, tracker: @tracker)
    pr_result.stubs(:respond_to?).with(:tracker).returns(true)
    Adw::Actors::CreatePullRequest.stubs(:result).returns(pr_result)

    done_result = stub(success?: true, error: nil, tracker: @tracker)
    done_result.stubs(:respond_to?).with(:tracker).returns(true)
    Adw::Actors::MarkDone.stubs(:result).returns(done_result)

    Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "creating_pr"
    )
  end

  def test_recovery_fails_if_actor_in_sequence_fails
    Adw::Tracker.stubs(:load).with(@issue_number).returns(@tracker)
    Adw::Tracker.stubs(:update)
    Adw::Tracker.stubs(:save)

    fetch_result = stub(success?: true, error: nil)
    Adw::Actors::FetchIssue.stubs(:result).returns(fetch_result)

    checkout_result = stub(success?: true, error: nil)
    Adw::Actors::CheckoutBranch.stubs(:result).returns(checkout_result)

    # First actor in "committing" sequence fails
    commit_result = stub(success?: false, error: "git commit failed")
    Adw::Actors::CommitChanges.stubs(:result).returns(commit_result)

    result = Adw::Workflows::RecoverPipeline.result(
      issue_number: @issue_number,
      adw_id: @adw_id,
      logger: @logger,
      resume_from: "committing"
    )

    refute result.success?
    assert_match(/CommitChanges failed/, result.error)
  end
end
