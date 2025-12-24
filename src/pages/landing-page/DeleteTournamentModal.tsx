import React from "react";

type DeleteTournamentModalProps = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  isActionLoading: boolean;
};

const DeleteTournamentModal: React.FC<DeleteTournamentModalProps> = ({
  open,
  onCancel,
  onConfirm,
  isActionLoading,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <h3 className="text-2xl font-bold text-white mb-2">
          Delete tournament?
        </h3>
        <p className="text-purple-200 mb-4">
          This will permanently delete the tournament and all of its teams,
          groups, and matches. This action cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
          >
            Cancel
          </button>
          <button
            disabled={isActionLoading}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white disabled:opacity-70"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteTournamentModal;
