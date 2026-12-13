import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, UserRound, UsersRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorState from "../../components/ErrorState.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import TextArea from "../../components/TextArea.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { useToast } from "../../hooks/useToast.js";
import {
  getProject,
  getProjectJoinStatus,
  listIssues,
  requestToJoinProject,
} from "../../services/issueApi.js";
import { getApiErrorMessage } from "../../services/platformApi.js";
import { IssueStatusBadge, IssueTypeLabel } from "../issues/IssueBadges.jsx";

const issuePageSize = 6;

const projectStatusLabels = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  archived: "Archived",
};

const projectStatusStyles = {
  pending: "bg-warning/10 text-warning",
  approved: "bg-success/10 text-success",
  rejected: "bg-danger/10 text-danger",
  archived: "bg-surface-subtle text-muted",
};

function entityId(entity) {
  if (typeof entity === "string") return entity.toLowerCase();
  const id = entity?._id ?? entity?.id;
  return id === undefined || id === null ? "" : String(id).toLowerCase();
}

function getProjectError(error) {
  if (error.response?.status === 400) {
    return {
      title: "Invalid project link",
      message: "The project ID in this link is invalid. Return to Project Discovery to choose a project.",
      canRetry: false,
    };
  }
  if (error.response?.status === 404) {
    return {
      title: "Project unavailable",
      message: "This project was not found or is not available to your account.",
      canRetry: false,
    };
  }
  return {
    title: "Project could not be loaded",
    message: getApiErrorMessage(error, "Project details could not be loaded."),
    canRetry: true,
  };
}

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const { user, status: authStatus } = useAuth();
  const { notify } = useToast();
  const [project, setProject] = useState(null);
  const [loadState, setLoadState] = useState("loading");
  const [projectError, setProjectError] = useState(null);
  const [projectReloadKey, setProjectReloadKey] = useState(0);
  const [relatedIssues, setRelatedIssues] = useState([]);
  const [relatedMeta, setRelatedMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [relatedIssuesPage, setRelatedIssuesPage] = useState(1);
  const [relatedIssuesState, setRelatedIssuesState] = useState("idle");
  const [relatedIssuesError, setRelatedIssuesError] = useState("");
  const [relatedIssuesReloadKey, setRelatedIssuesReloadKey] = useState(0);
  const [joinRequest, setJoinRequest] = useState(null);
  const [joinStatusState, setJoinStatusState] = useState("loading");
  const [joinStatusError, setJoinStatusError] = useState("");
  const [joinStatusReloadKey, setJoinStatusReloadKey] = useState(0);
  const [joinMessage, setJoinMessage] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);
  const joinSubmissionInProgress = useRef(false);

  useEffect(() => {
    if (authStatus === "loading") return undefined;

    const controller = new AbortController();
    setProject(null);
    setLoadState("loading");
    setProjectError(null);
    setRelatedIssuesState("idle");
    setRelatedIssues([]);
    setRelatedIssuesPage(1);
    setJoinRequest(null);
    setJoinStatusState("loading");
    setJoinStatusError("");
    setJoinMessage("");
    setJoinError("");

    async function loadProject() {
      try {
        const result = await getProject(projectId, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setProject(result);
        setLoadState("ready");

        if (!user) {
          setJoinRequest(null);
          setJoinStatusState("ready");
          return;
        }

        try {
          const request = await getProjectJoinStatus(projectId, { signal: controller.signal });
          if (controller.signal.aborted) return;
          setJoinRequest(request);
          setJoinStatusState("ready");
        } catch (error) {
          if (controller.signal.aborted) return;
          setJoinStatusError(getApiErrorMessage(error, "Your membership status could not be loaded."));
          setJoinStatusState("error");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setProjectError(getProjectError(error));
        setLoadState("error");
      }
    }

    loadProject();

    return () => controller.abort();
  }, [authStatus, user?.id, projectId, projectReloadKey, joinStatusReloadKey]);

  useEffect(() => {
    if (!project || entityId(project) !== entityId(projectId)) return undefined;

    const controller = new AbortController();
    setRelatedIssuesState("loading");
    setRelatedIssuesError("");

    listIssues(
      { projectId, page: relatedIssuesPage, limit: issuePageSize, sort: "updated" },
      { signal: controller.signal },
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setRelatedIssues(result.data.issues);
        setRelatedMeta(result.meta);
        setRelatedIssuesState("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setRelatedIssuesError(getApiErrorMessage(error, "Related issues could not be loaded."));
        setRelatedIssuesState("error");
      });

    return () => controller.abort();
  }, [project, projectId, relatedIssuesPage, relatedIssuesReloadKey]);

  if (loadState === "loading") return <LoadingState label="Loading project details" rows={5} />;
  if (loadState === "error") {
    return (
      <div className="grid justify-items-start gap-4">
        <ErrorState
          title={projectError.title}
          message={projectError.message}
          onRetry={projectError.canRetry ? () => setProjectReloadKey((key) => key + 1) : undefined}
        />
        <Button
          as={Link}
          to="/projects"
          variant="secondary"
          startIcon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />}
        >
          Back to Project Discovery
        </Button>
      </div>
    );
  }
  if (!project) return null;

  const members = Array.isArray(project.members) ? project.members : [];
  const userId = entityId(user);
  const ownerId = entityId(project.owner);
  const isOwner = userId !== "" && ownerId === userId;
  const isMember = userId !== "" && members.some((member) => entityId(member.student) === userId);
  const canCreateIssue = project.status === "approved"
    && (user?.role === "admin" || isOwner || isMember);
  const requestStatus = isMember ? "approved" : joinRequest?.status;
  const canRequestMembership = user?.role === "student"
    && project.status === "approved"
    && project.visibility === "public"
    && !isOwner
    && !isMember;
  const canSubmitJoinRequest = canRequestMembership
    && joinStatusState === "ready"
    && !["pending", "approved"].includes(requestStatus);

  async function handleJoinRequest() {
    if (joinSubmissionInProgress.current) return;
    joinSubmissionInProgress.current = true;
    setJoining(true);
    setJoinError("");

    try {
      const submittedRequest = await requestToJoinProject(projectId, joinMessage);
      setJoinRequest(submittedRequest);
      setJoinStatusState("ready");
      setJoinMessage("");
      notify("Your request to join this project was sent.", { tone: "success" });

      const [projectRefresh, statusRefresh] = await Promise.allSettled([
        getProject(projectId),
        getProjectJoinStatus(projectId),
      ]);

      const refreshErrors = [];
      if (projectRefresh.status === "fulfilled") {
        setProject(projectRefresh.value);
      } else {
        refreshErrors.push("project membership information");
      }

      if (statusRefresh.status === "fulfilled") {
        setJoinRequest(statusRefresh.value);
      } else {
        setJoinRequest(submittedRequest);
        refreshErrors.push("request status");
      }

      if (refreshErrors.length > 0) {
        notify(`Your request was sent, but ${refreshErrors.join(" and ")} could not be refreshed.`, { tone: "error" });
      }
    } catch (error) {
      if (error.response?.status === 409 && error.response?.data?.error?.code === "JOIN_REQUEST_EXISTS") {
        setJoinStatusState("loading");
        try {
          const request = await getProjectJoinStatus(projectId);
          setJoinRequest(request);
          setJoinStatusState("ready");
          setJoinError("A request or membership already exists for this project.");
        } catch (statusError) {
          setJoinStatusError(getApiErrorMessage(statusError, "Your membership status could not be refreshed."));
          setJoinStatusState("error");
        }
      } else {
        setJoinError(getApiErrorMessage(error, "Your join request could not be sent."));
      }
    } finally {
      joinSubmissionInProgress.current = false;
      setJoining(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Project"
        title={project.title}
        description={project.description}
        actions={(
          <Button
            as={Link}
            to="/projects"
            variant="secondary"
            startIcon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />}
          >
            Back to Project Discovery
          </Button>
        )}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 gap-8">
          <section aria-labelledby="repository-heading" className="border-y border-line py-5">
            <h2 id="repository-heading" className="text-sm font-semibold text-ink">Repository</h2>
            <a
              href={project.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex max-w-full items-start gap-2 break-all text-sm text-accent hover:underline"
            >
              <span>{project.repositoryUrl}</span>
              <ExternalLink aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            </a>
          </section>

          <section aria-labelledby="technologies-heading">
            <h2 id="technologies-heading" className="text-sm font-semibold text-ink">Technologies</h2>
            {project.technologies?.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2 p-0">
                {project.technologies.map((technology) => (
                  <li key={technology} className="list-none rounded bg-surface-subtle px-2.5 py-1.5 text-sm font-medium text-copy">
                    {technology}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">No technologies listed.</p>
            )}
          </section>

          <section aria-labelledby="related-issues-heading" className="border-t border-line pt-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 id="related-issues-heading" className="text-base font-semibold text-ink">Related issues</h2>
                {relatedIssuesState === "ready" && (
                  <span className="text-xs text-muted">
                    {relatedMeta.total} {relatedMeta.total === 1 ? "issue" : "issues"}
                  </span>
                )}
              </div>
              {canCreateIssue && (
                <Button as={Link} to={`/issues/new?projectId=${encodeURIComponent(projectId)}`} size="sm">
                  Report an issue
                </Button>
              )}
            </div>

            {relatedIssuesState === "loading" && <LoadingState label="Loading related issues" rows={2} />}
            {relatedIssuesState === "error" && (
              <ErrorState
                title="Related issues could not be loaded"
                message={relatedIssuesError}
                onRetry={() => setRelatedIssuesReloadKey((key) => key + 1)}
              />
            )}
            {relatedIssuesState === "ready" && relatedIssues.length === 0 && (
              <EmptyState
                title="No related issues yet"
                description="Issues for this project will appear here when they are reported."
              />
            )}
            {relatedIssuesState === "ready" && relatedIssues.length > 0 && (
              <>
                <ul className="grid list-none gap-3 p-0 sm:grid-cols-2">
                  {relatedIssues.map((issue) => (
                    <li key={issue._id} className="min-w-0 border border-line bg-surface p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <IssueTypeLabel type={issue.type} />
                        <IssueStatusBadge status={issue.status} />
                      </div>
                      <Link
                        to={`/issues/${issue._id}`}
                        className="mt-3 block break-words text-sm font-semibold leading-5 text-ink no-underline hover:text-accent"
                      >
                        {issue.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                {relatedMeta.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">
                      Page {relatedMeta.page} of {relatedMeta.totalPages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={relatedIssuesPage <= 1}
                        onClick={() => setRelatedIssuesPage((page) => Math.max(1, page - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={relatedIssuesPage >= relatedMeta.totalPages}
                        onClick={() => setRelatedIssuesPage((page) => page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <aside className="grid content-start gap-6 border-t border-line pt-5 text-sm lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <section aria-labelledby="project-information-heading" className="grid gap-4">
            <h2 id="project-information-heading" className="font-semibold text-ink">Project information</h2>
            <p className="flex items-center gap-2 text-copy">
              <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
              <span>{project.owner?.name ?? "Owner information unavailable"}</span>
              {isOwner && <span className="text-xs text-muted">(you)</span>}
            </p>
            <p className="flex items-center gap-2 text-copy">
              <span className="text-muted">Status</span>
              <span className={`inline-flex min-h-6 items-center rounded px-2 text-xs font-semibold ${projectStatusStyles[project.status] ?? projectStatusStyles.archived}`}>
                {projectStatusLabels[project.status] ?? project.status}
              </span>
            </p>
            {isOwner && (
              <p role="status" className="border-t border-line pt-4 text-sm text-copy">
                You own this project, so you don’t need to request membership.
              </p>
            )}
            {isMember && (
              <p role="status" className="border-t border-line pt-4 text-sm font-medium text-success">
                Your membership is accepted. You are a project member.
              </p>
            )}
            {!isOwner && !isMember && canRequestMembership && joinStatusState === "loading" && (
              <div className="border-t border-line pt-4">
                <LoadingState label="Checking membership request" rows={1} />
              </div>
            )}
            {!isOwner && !isMember && canRequestMembership && joinStatusState === "error" && (
              <div className="grid gap-3 border-t border-line pt-4">
                <ErrorState
                  title="Membership status unavailable"
                  message={joinStatusError}
                  onRetry={() => setJoinStatusReloadKey((key) => key + 1)}
                />
              </div>
            )}
            {!isOwner && !isMember && requestStatus === "pending" && (
              <p role="status" className="border-t border-line pt-4 text-sm font-medium text-warning">
                Your request is pending project-owner review.
              </p>
            )}
            {!isOwner && !isMember && requestStatus === "approved" && (
              <p role="status" className="border-t border-line pt-4 text-sm font-medium text-success">
                Your membership has been accepted.
              </p>
            )}
            {!isOwner && !isMember && requestStatus === "rejected" && (
              <p role="status" className="border-t border-line pt-4 text-sm text-copy">
                Your previous request was declined. You can submit a new request.
              </p>
            )}
            {!isOwner && !isMember && requestStatus === "cancelled" && (
              <p role="status" className="border-t border-line pt-4 text-sm text-copy">
                Your previous request or membership was cancelled. You can request to join again.
              </p>
            )}
            {canSubmitJoinRequest && (
              <div className="grid gap-3 border-t border-line pt-4">
                <TextArea
                  label="Message to the project owner (optional)"
                  value={joinMessage}
                  onChange={(event) => {
                    setJoinMessage(event.target.value);
                    setJoinError("");
                  }}
                  maxLength={1000}
                  disabled={joining}
                  hint="Share why you’d like to join. Maximum 1,000 characters."
                />
                {joinError && <p role="alert" className="text-sm text-danger">{joinError}</p>}
                <div>
                  <Button loading={joining} onClick={handleJoinRequest}>
                    {requestStatus === "rejected" || requestStatus === "cancelled"
                      ? "Request to Join Again"
                      : "Join Project"}
                  </Button>
                </div>
              </div>
            )}
            {joinError && !canSubmitJoinRequest && (
              <p role="alert" className="text-sm text-danger">{joinError}</p>
            )}
          </section>

          <section aria-labelledby="members-heading" className="grid gap-3 border-t border-line pt-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="members-heading" className="font-semibold text-ink">Members</h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <UsersRound aria-hidden="true" className="h-4 w-4" />
                {members.length}
              </span>
            </div>
            {members.length > 0 ? (
              <ul className="grid list-none gap-3 p-0">
                {members.map((membership) => {
                  const member = membership.student;
                  if (!member) return null;

                  return (
                    <li key={entityId(member)} className="flex min-w-0 items-center gap-3">
                      {member.profileImage ? (
                        <img
                          src={member.profileImage}
                          alt=""
                          loading="lazy"
                          className="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-subtle text-xs font-semibold text-copy">
                          {member.name?.slice(0, 1).toUpperCase() ?? "?"}
                        </span>
                      )}
                      <span className="truncate text-copy">{member.name ?? "Campus member"}</span>
                      {entityId(member) === userId && <span className="text-xs text-muted">(you)</span>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted">No members yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
