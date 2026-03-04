# frozen_string_literal: true

module Adw
  module Workflows
    class RecoverPipeline < Actor
      input :issue_number
      input :adw_id
      input :logger
      input :resume_from

      # Statuses from which we can resume, mapped to the remaining actor sequence.
      # "implementing" (with changes) resumes from testing onward.
      RESUME_SEQUENCES = {
        "implementing" => [
          Adw::Actors::TestWithResolution,
          Adw::Actors::PublishTestResults,
          Adw::Actors::ReviewCode,
          Adw::Actors::ReviewIssue,
          Adw::Actors::GenerateDocs,
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "testing" => [
          Adw::Actors::TestWithResolution,
          Adw::Actors::PublishTestResults,
          Adw::Actors::ReviewCode,
          Adw::Actors::ReviewIssue,
          Adw::Actors::GenerateDocs,
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "reviewing" => [
          Adw::Actors::ReviewCode,
          Adw::Actors::ReviewIssue,
          Adw::Actors::GenerateDocs,
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "reviewing_issue" => [
          Adw::Actors::GenerateDocs,
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "documenting" => [
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "committing" => [
          Adw::Actors::CommitChanges,
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ],
        "creating_pr" => [
          Adw::Actors::CreatePullRequest,
          Adw::Actors::MarkDone
        ]
      }.freeze

      RECOVERABLE_STATUSES = RESUME_SEQUENCES.keys.freeze

      def call
        # Load existing tracker
        tracker = Adw::Tracker.load(issue_number)
        unless tracker
          fail!(error: "No tracker found for issue ##{issue_number}")
        end

        # Override adw_id for recovery session (keep original tracker data)
        tracker[:adw_id] = adw_id

        # Validate resume_from
        actors = RESUME_SEQUENCES[resume_from]
        unless actors
          fail!(error: "Cannot recover from status '#{resume_from}'. Recoverable: #{RECOVERABLE_STATUSES.join(', ')}")
        end

        # Update tracker to indicate recovery
        logger.info("[RecoverPipeline] Recovering issue ##{issue_number} from status '#{resume_from}'")
        Adw::Tracker.update(tracker, issue_number, resume_from, logger)

        # Fetch issue data
        fetch_result = Adw::Actors::FetchIssue.result(
          issue_number: issue_number,
          adw_id: adw_id,
          logger: logger
        )
        unless fetch_result.success?
          fail!(error: "FetchIssue failed: #{fetch_result.error}")
        end

        # Checkout the branch
        checkout_result = Adw::Actors::CheckoutBranch.result(
          issue_number: issue_number,
          adw_id: adw_id,
          logger: logger,
          tracker: tracker
        )
        unless checkout_result.success?
          fail!(error: "CheckoutBranch failed: #{checkout_result.error}")
        end

        # Execute remaining actors in sequence
        current_tracker = tracker
        actors.each do |actor_class|
          logger.info("[RecoverPipeline] Running #{actor_class.name.split('::').last}")
          result = actor_class.result(
            issue_number: issue_number,
            adw_id: adw_id,
            logger: logger,
            tracker: current_tracker
          )
          unless result.success?
            fail!(error: "#{actor_class.name.split('::').last} failed: #{result.error}")
          end
          # Propagate updated tracker if the actor outputs one
          current_tracker = result.tracker if result.respond_to?(:tracker) && result.tracker
        end

        logger.info("[RecoverPipeline] Recovery completed for issue ##{issue_number}")
      end
    end
  end
end
