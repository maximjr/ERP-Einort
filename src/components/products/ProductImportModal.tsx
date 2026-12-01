import React from 'react';
import { Download } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/FormControls';
import { exportToCsv } from '../../utils/formatters';

interface ProductImportModalProps {
  open: boolean;
  onClose: () => void;
  csvText: string;
  onChangeCsvText: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const SAMPLE_ROWS = [
  ['Mambo Milk Chocolate 100g', 'COC-2001', '617000200101', 'Coffee & Cocoa', 'pcs', 650, 1000, 40, 10],
  ['Nescafé Classic Jar 100g', 'BEV-2004', '617000200401', 'Beverages', 'pcs', 2400, 3200, 24, 6],
];

export const ProductImportModal: React.FC<ProductImportModalProps> = ({
  open,
  onClose,
  csvText,
  onChangeCsvText,
  onSubmit,
}) => {
  const rowCount = Math.max(
    0,
    csvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean).length - 1
  );

  const handleDownloadTemplate = () => {
    exportToCsv(
      'einort-product-import-template.csv',
      ['Name', 'SKU', 'Barcode', 'Category', 'Unit', 'CostPrice', 'SellingPrice', 'Stock', 'MinThreshold'],
      SAMPLE_ROWS
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import Products via CSV"
      subtitle="Paste comma-separated catalog rows matching the column header format below."
      size="md"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            Detected data rows: {rowCount}
          </span>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:underline"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Template</span>
          </button>
        </div>

        <TextArea
          rows={6}
          value={csvText}
          onChange={(e) => onChangeCsvText(e.target.value)}
          className="text-xs font-mono bg-slate-50"
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={rowCount === 0}>
            Import {rowCount > 0 ? `${rowCount} Row(s)` : 'Rows'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
