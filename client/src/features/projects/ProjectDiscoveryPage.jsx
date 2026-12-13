import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, UserRound, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorState from "../../components/ErrorState.jsx";
import LoadingState from "../../components/LoadingState.jsx";
import SearchField from "../../components/SearchField.jsx";
import TextField from "../../components/TextField.jsx";
import { getApiErrorMessage } from "../../services/platformApi.js";
import { listProjects } from "../../services/issueApi.js";

const pageSize = 12;

function ProjectCard({ project }) {
  const memberCount = Array.isArray(project.members)
    ? project.members.length
    : Number.isInteger(project.memberCount)
      ? project.memberCount
      : null;

  return (
    <article className="flex min-w-0 flex-col border border-line bg-surface p-5">
      <Link
        to={`/projects/${project._id}`}
        className="rounded-sm text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <h2 className="text-base font-semibold leading-6 hover:text-accent">{project.title}</h2>
      </Link>
      <p className="mt-2 line-clamp-4 flex-1 text-sm leading-5 text-copy">{project.description}</p>

      {project.technologies.length > 0 && (
        <ul aria-label="Technologies" className="mt-4 flex flex-wrap gap-2 p-0">
          {project.technologies.map((technology) => (
            <li key={technology} className="list-none rounded bg-surface-subtle px-2 py-1 text-xs font-medium text-copy">
              {technology}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
        <span className="inline-flex min-w-0 items-center gap-2">
          <UserRound aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="truncate">{project.owner?.name ?? "Owner information unavailable"}</span>
        </span>
        {memberCount !== null && (
          <span className="inline-flex items-center gap-1.5">
            <UsersRound aria-hidden="true" className="h-4 w-4" />
            {memberCount} {memberCount === 1 ? "member" : "members"}
          </span>
        )}
      </div>
    </article>
  );
}

export default function ProjectDiscoveryPage() {
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [technology, setTechnology] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadState, setLoadState] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadState("loading");
      setErrorMessage("");

      const params = { page, limit: pageSize, sort: "updated" };
      if (search.trim()) params.search = search.trim();
      if (technology.trim()) params.technology = technology.trim();

      try {
        const result = await listProjects(params, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setProjects(result.data.projects);
        setMeta(result.meta);
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(getApiErrorMessage(error, "Projects could not be loaded."));
        setLoadState("error");
      }
    }, search.trim() || technology.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, technology, reloadKey]);

  function updateSearch(value) {
    setSearch(value);
    setPage(1);
  }

  function updateTechnology(event) {
    setTechnology(event.target.value);
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setTechnology("");
    setPage(1);
  }

  const hasFilters = Boolean(search.trim() || technology.trim());
  const firstItem = meta.total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, meta.total);

  return (
    <div>
      <p className="mb-5 text-sm text-copy">Find a project to learn, collaborate, and contribute.</p>
      <section aria-label="Project filters" className="mb-6 grid gap-4 border-y border-line py-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.55fr)]">
        <SearchField
          label="Search projects"
          value={search}
          onValueChange={updateSearch}
          placeholder="Search names, descriptions, or technologies"
          maxLength={100}
        />
        <TextField
          label="Technology"
          value={technology}
          onChange={updateTechnology}
          placeholder="e.g. React"
          hint="Exact match; leave blank to show all technologies."
          maxLength={40}
        />
      </section>

      {loadState === "loading" && <LoadingState label="Loading projects" rows={6} />}

      {loadState === "error" && (
        <ErrorState
          title="Projects could not be loaded"
          message={errorMessage}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {loadState === "ready" && projects.length === 0 && (
        <EmptyState
          icon={Compass}
          title={hasFilters ? "No matching projects" : "No projects available yet"}
          description={hasFilters
            ? "Try changing or clearing your search and technology filter."
            : "Approved public projects will appear here when they are available."}
          action={hasFilters ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : undefined}
        />
      )}

      {loadState === "ready" && projects.length > 0 && (
        <>
          <ul aria-label="Projects" className="grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <li key={project._id}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">Showing {firstItem}–{lastItem} of {meta.total} projects</p>
            <nav aria-label="Project pages" className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                startIcon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="min-w-16 text-center text-xs text-copy">
                {meta.page} / {Math.max(meta.totalPages, 1)}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= meta.totalPages}
                endIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}
