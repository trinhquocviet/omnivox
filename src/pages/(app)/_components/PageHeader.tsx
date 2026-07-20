import { usePageContext } from 'vike-react/usePageContext';

export function PageHeader() {
  const pageContext = usePageContext();
  const { title, description, PageHeaderActions } = pageContext.config;

  if (!title && !description) return null;

  return (
    <div className="mb-8 max-w-6xl mx-auto w-full flex items-end justify-between">
      <div>
        {title && <h1 className="text-2xl font-bold text-primary tracking-tight">{title as string}</h1>}
        {description && <p className="text-gray-500 text-sm">{description as string}</p>}
      </div>
      <div id="header-actions">
        {PageHeaderActions && <PageHeaderActions />}
      </div>
    </div>
  );
}
