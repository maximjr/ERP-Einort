import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { Modal } from './Modal';
import { Button } from './Button';

export const ConfirmDialog: React.FC = () => {
  const { confirmConfig, dismissConfirm } = useERP();

  if (!confirmConfig) return null;

  return (
    <Modal
      open={Boolean(confirmConfig)}
      onClose={dismissConfirm}
      title={confirmConfig.title}
      size="sm"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={dismissConfirm}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={confirmConfig.destructive ? 'danger' : 'primary'}
            onClick={() => {
              confirmConfig.onConfirm();
              dismissConfirm();
            }}
          >
            {confirmConfig.confirmLabel || 'Confirm'}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`p-2 rounded-md shrink-0 ${
            confirmConfig.destructive
              ? 'bg-red-50 text-red-600'
              : 'bg-blue-50 text-[#1D4ED8]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed pt-0.5">
          {confirmConfig.message}
        </p>
      </div>
    </Modal>
  );
};
