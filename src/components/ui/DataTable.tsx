import React from 'react';

interface DataTableProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const DataTableShell: React.FC<DataTableProps> = ({
  children,
  footer,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">{children}</div>
      {footer && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
};
