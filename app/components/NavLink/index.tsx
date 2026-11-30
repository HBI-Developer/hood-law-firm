import { useDispatch } from "react-redux";
import { useMatch, useNavigate, useResolvedPath } from "react-router";
import { ANIMATION_DURATION } from "~/constants";
import { isLoading } from "~/store/slices/loading";

interface Props {
  to: string;
  children: React.ReactNode;
  className?: string | ((props: { isActive: boolean }) => string);
  end?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

export default function NavLink({ to, children, className, end, onClick }: Props) {
  const navigate = useNavigate(),
    resolved = useResolvedPath(to),
    match = useMatch({ path: resolved.pathname, end: end ?? false }),
    isActive = Boolean(match),
    dispatch = useDispatch(),
    computedClassName = typeof className === "function" ? className({ isActive }) : className,
    handleNavigation = (e: React.MouseEvent) => {
      // Let the browser handle new-tab / new-window intents.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      if (isActive) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      dispatch(isLoading());
      setTimeout(() => {
        onClick?.(e);
        void navigate(to);
      }, ANIMATION_DURATION);
    };

  return (
    <a href={to} onClick={handleNavigation} className={computedClassName}>
      {children}
    </a>
  );
}
