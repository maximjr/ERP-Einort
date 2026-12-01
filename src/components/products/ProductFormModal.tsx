import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { SystemPreferences } from '../../types/erp';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import {
  FormField,
  SelectInput,
  TextArea,
  TextInput,
} from '../ui/FormControls';

export interface ProductFormData {
  name: string;
  description: string;
  sku: string;
  barcode: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minThreshold: number;
  imageUrl: string;
}

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  editingId: string | null;
  form: ProductFormData;
  setForm: React.Dispatch<React.SetStateAction<ProductFormData>>;
  onSubmit: (e: React.FormEvent) => void;
  units: string[];
  currency: SystemPreferences['currency'];
  duplicateSkuExists: boolean;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  onClose,
  editingId,
  form,
  setForm,
  onSubmit,
  units,
  currency,
  duplicateSkuExists,
}) => {
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const unitMargin = form.sellingPrice - form.costPrice;
  const isNegativeMargin = unitMargin < 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingId ? 'Edit Product' : 'Add New Product'}
      subtitle="Configure catalog pricing, barcode identifiers, and stock thresholds."
      size="lg"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Product Name" required className="sm:col-span-2">
            <TextInput
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Boyo Highland Arabica Coffee 250g"
            />
          </FormField>

          <FormField label="Description" className="sm:col-span-2">
            <TextArea
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </FormField>

          <FormField label="SKU" required>
            <TextInput
              required
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
              className="font-mono"
            />
            {duplicateSkuExists && (
              <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>Another active product in this workspace uses this SKU.</span>
              </p>
            )}
          </FormField>

          <FormField label="Barcode">
            <TextInput
              value={form.barcode}
              onChange={(e) =>
                setForm((f) => ({ ...f, barcode: e.target.value }))
              }
              className="font-mono"
            />
          </FormField>

          <FormField label="Category">
            <SelectInput
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
            >
              <option>Beverages</option>
              <option>Coffee &amp; Cocoa</option>
              <option>Pantry &amp; Oils</option>
              <option>Grains &amp; Flour</option>
              <option>Household</option>
              <option>Dairy &amp; Breakfast</option>
              <option>General</option>
            </SelectInput>
          </FormField>

          <FormField label="Unit of Measurement">
            <SelectInput
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            >
              {units.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </SelectInput>
          </FormField>

          <FormField label={`Cost Price (${currency})`} required>
            <TextInput
              type="number"
              min="0"
              required
              value={form.costPrice}
              onChange={(e) =>
                setForm((f) => ({ ...f, costPrice: Number(e.target.value) }))
              }
              className="font-mono"
            />
          </FormField>

          <FormField label={`Selling Price (${currency})`} required>
            <TextInput
              type="number"
              min="0"
              required
              value={form.sellingPrice}
              onChange={(e) =>
                setForm((f) => ({ ...f, sellingPrice: Number(e.target.value) }))
              }
              className="font-mono"
            />
          </FormField>

          <FormField
            label={editingId ? 'Current Stock Quantity' : 'Initial Stock Quantity'}
          >
            <TextInput
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) =>
                setForm((f) => ({ ...f, stock: Number(e.target.value) }))
              }
              className="font-mono"
            />
          </FormField>

          <FormField label="Minimum Stock Threshold">
            <TextInput
              type="number"
              min="0"
              value={form.minThreshold}
              onChange={(e) =>
                setForm((f) => ({ ...f, minThreshold: Number(e.target.value) }))
              }
              className="font-mono"
            />
          </FormField>

          <FormField label="Product Image (Optional Upload)" className="sm:col-span-2">
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-slate-50 hover:file:bg-slate-100"
              />
              {form.imageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, imageUrl: '' }))}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove image
                </button>
              )}
            </div>
          </FormField>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span>Unit Margin:</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                isNegativeMargin ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {formatCurrency(unitMargin, currency)}
            </span>
            {isNegativeMargin && (
              <span className="text-[11px] font-medium text-red-600">
                (Selling below cost)
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={duplicateSkuExists}>
              {editingId ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
