import { useTranslation } from "react-i18next";
export function PageHeader({
  title,
  subtitle,
  children,
  testid
}) {
  return <div className="flex flex-wrap items-end justify-between gap-4 mb-6" data-testid={testid}>
      <div>
        <h1 className="font-display desk-title text-2xl sm:text-3xl tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm desk-subtitle mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>;
}
export function Card({
  className = "",
  children,
  ...rest
}) {
  return <div className={`card-surface desk-card p-5 sm:p-6 ${className}`} {...rest}>
      {children}
    </div>;
}
export function Empty({
  children
}) {
  return <div className="desk-empty">{children}</div>;
}
export function Loading() {
  const {
    t
  } = useTranslation();
  return <div className="desk-skeleton" role="status" aria-label={t("page.loading")} data-testid="page-loading">
      <div className="desk-skeleton-row w-40" /><div className="desk-skeleton-row" />
      <div className="desk-skeleton-row" /><div className="desk-skeleton-row w-60" />
      <span className="sr-only">{t("page.loading")}</span>
    </div>;
}
