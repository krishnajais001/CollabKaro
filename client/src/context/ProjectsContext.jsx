import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { projectAPI } from "../lib/api";
import { useAuth } from "./AuthContext";

const ProjectsContext = createContext(null);

export function ProjectsProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchProjects = useCallback(async () => {
    if (!isAuthenticated) {
      setProjects([]);
      return [];
    }
    setLoading(true);
    setError("");
    try {
      const res = await projectAPI.list();
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setProjects(list);
      return list;
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load projects.");
      return [];
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const getRoleForProject = useCallback(
    (projectId) => {
      const found = projects.find((entry) => entry?.project?._id === projectId);
      return found?.role || null;
    },
    [projects],
  );

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        loading,
        error,
        fetchProjects,
        getRoleForProject,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const ctx = useContext(ProjectsContext);
  if (!ctx) {
    throw new Error("useProjects must be used inside ProjectsProvider");
  }
  return ctx;
}
