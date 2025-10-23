import { X, AlertTriangle, Lock } from "lucide-react";

const ConfirmationModal = ({ isOpen, onClose, onConfirm, competitionType }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-blur-sm bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <div className="h-10 w-10 bg-red-100 rounded-full flex items-center justify-center mr-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Finalize Scores
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <div className="flex items-center mb-3">
              <Lock className="h-5 w-5 text-orange-500 mr-2" />
              <span className="font-medium text-gray-900">
                {competitionType} CORONATION Scores
              </span>
            </div>
            <p className="text-gray-600 mb-4">
              Are you sure you want to finalize these scores? Once confirmed,
              you will not be able to edit them anymore.
            </p>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 text-orange-500 mr-2 mt-0.5" />
              <div>
                <h4 className="font-medium text-orange-800 mb-1">
                  Important Notice
                </h4>
                <ul className="text-sm text-orange-700 space-y-1">
                  <li>• Scores will be permanently locked</li>
                  <li>• You can still view the scores</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium flex items-center justify-center"
            >
              <Lock className="h-4 w-4 mr-2" />
              Finalize Scores
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
