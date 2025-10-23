import { useState, useEffect } from "react";
import { Save, Calculator, Lock, CheckCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import supabase from "../../../utils/supabase";
import ConfirmationModal from "../Judge/ConfirmationModal";

const MsCastecrimPreliminaryScoring = () => {
  const { user } = useAuth();
  const [scores, setScores] = useState({
    1: {
      judge1: "",
      judge2: "",
      judge3: "",
      judge4: "",
      judge5: "",
    },
    2: {
      judge1: "",
      judge2: "",
      judge3: "",
      judge4: "",
      judge5: "",
    },
    3: {
      judge1: "",
      judge2: "",
      judge3: "",
      judge4: "",
      judge5: "",
    },
    4: {
      judge1: "",
      judge2: "",
      judge3: "",
      judge4: "",
      judge5: "",
    },
    5: {
      judge1: "",
      judge2: "",
      judge3: "",
      judge4: "",
      judge5: "",
    },
  });

  const [calculatedAverages, setCalculatedAverages] = useState({});
  const [calculatedPercentages, setCalculatedPercentages] = useState({});
  const [isLocked, setIsLocked] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [lastSaved, setLastSaved] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Load existing scores on component mount
  useEffect(() => {
    const loadExistingScores = async () => {
      if (!user) return;

      try {
        // First try to load from localStorage
        const localStorageKey = `ms_castecrim_preliminary_scores_${user.id}`;
        const savedScores = localStorage.getItem(localStorageKey);

        if (savedScores) {
          const parsedScores = JSON.parse(savedScores);
          setScores(parsedScores.scores);
          setCalculatedAverages(parsedScores.calculatedAverages);
          setCalculatedPercentages(parsedScores.calculatedPercentages);
          setLastSaved(parsedScores.lastSaved);
        }

        // Then load from Supabase
        const { data, error } = await supabase
          .from("ms_castecrim_preliminary_scores")
          .select("*")
          .order("participant_number");

        if (error) {
          console.error("Error loading scores:", error);
          return;
        }

        if (data && data.length > 0) {
          // Check if scores are locked
          const isLockedStatus = data[0].is_locked;
          setIsLocked(isLockedStatus);

          // Only load from Supabase if scores are locked (finalized)
          // Otherwise, keep localStorage data for ongoing work
          if (isLockedStatus) {
            // Load scores into state
            const loadedScores = {};
            data.forEach((row) => {
              loadedScores[row.participant_number] = {
                judge1: row.judge_1_score.toString(),
                judge2: row.judge_2_score.toString(),
                judge3: row.judge_3_score.toString(),
                judge4: row.judge_4_score.toString(),
                judge5: row.judge_5_score.toString(),
              };
            });
            setScores(loadedScores);

            // Calculate averages and percentages for loaded scores
            const calculatedAverages = {};
            const calculatedPercentages = {};
            Object.keys(loadedScores).forEach((entry) => {
              const entryScores = loadedScores[entry];
              const judgeScores = [
                parseFloat(entryScores.judge1) || 0,
                parseFloat(entryScores.judge2) || 0,
                parseFloat(entryScores.judge3) || 0,
                parseFloat(entryScores.judge4) || 0,
                parseFloat(entryScores.judge5) || 0,
              ];
              const average =
                judgeScores.reduce((sum, score) => sum + score, 0) /
                judgeScores.length;
              const percentage = (average / 100) * 40; // 40% of the average

              calculatedAverages[entry] = average.toFixed(2);
              calculatedPercentages[entry] = percentage.toFixed(2);
            });
            setCalculatedAverages(calculatedAverages);
            setCalculatedPercentages(calculatedPercentages);
          }
        }
      } catch (error) {
        console.error("Unexpected error loading scores:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadExistingScores();
  }, [user]);

  const judges = [
    { key: "judge1", label: "JUDGE 1" },
    { key: "judge2", label: "JUDGE 2" },
    { key: "judge3", label: "JUDGE 3" },
    { key: "judge4", label: "JUDGE 4" },
    { key: "judge5", label: "JUDGE 5" },
  ];

  // Auto-save to localStorage
  const saveToLocalStorage = (scoresData, averagesData, percentagesData) => {
    if (!user) return;

    setIsSaving(true);
    const localStorageKey = `ms_castecrim_preliminary_scores_${user.id}`;
    const saveData = {
      scores: scoresData,
      calculatedAverages: averagesData,
      calculatedPercentages: percentagesData,
      lastSaved: new Date().toISOString(),
    };

    try {
      localStorage.setItem(localStorageKey, JSON.stringify(saveData));
      setLastSaved(saveData.lastSaved);
    } catch (error) {
      console.error("Error saving to localStorage:", error);
    } finally {
      setTimeout(() => setIsSaving(false), 500); // Show saving indicator briefly
    }
  };

  const handleScoreChange = (entry, judge, value) => {
    if (isLocked) return; // Prevent editing when locked

    const numValue = parseFloat(value) || 0;

    // Validate that the score is between 0 and 100
    if (numValue < 0 || numValue > 100) {
      return; // Don't update if score is out of range
    }

    const newScores = {
      ...scores,
      [entry]: {
        ...scores[entry],
        [judge]: value,
      },
    };

    setScores(newScores);

    // Clear field error when user starts typing
    const fieldKey = `${entry}-${judge}`;
    if (fieldErrors[fieldKey]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldKey];
        return newErrors;
      });
    }

    // Calculate average and percentage for this entry
    const entryScores = {
      ...scores[entry],
      [judge]: value,
    };

    const judgeScores = [
      parseFloat(entryScores.judge1) || 0,
      parseFloat(entryScores.judge2) || 0,
      parseFloat(entryScores.judge3) || 0,
      parseFloat(entryScores.judge4) || 0,
      parseFloat(entryScores.judge5) || 0,
    ];

    const average =
      judgeScores.reduce((sum, score) => sum + score, 0) / judgeScores.length;
    const percentage = (average / 100) * 40; // 40% of the average

    const newCalculatedAverages = {
      ...calculatedAverages,
      [entry]: average.toFixed(2),
    };

    const newCalculatedPercentages = {
      ...calculatedPercentages,
      [entry]: percentage.toFixed(2),
    };

    setCalculatedAverages(newCalculatedAverages);
    setCalculatedPercentages(newCalculatedPercentages);

    // Auto-save to localStorage
    saveToLocalStorage(
      newScores,
      newCalculatedAverages,
      newCalculatedPercentages
    );
  };

  const validateScores = () => {
    const errors = {};
    let hasErrors = false;

    // Check each entry's scores - all are required
    [1, 2, 3, 4, 5].forEach((entry) => {
      judges.forEach((judge) => {
        const fieldKey = `${entry}-${judge.key}`;
        const score = scores[entry][judge.key];

        if (!score || score.trim() === "") {
          errors[fieldKey] = `${judge.label} score is required`;
          hasErrors = true;
        } else {
          const numScore = parseFloat(score);
          if (numScore < 0 || numScore > 100) {
            errors[fieldKey] = "Score must be between 0-100";
            hasErrors = true;
          }
        }
      });
    });

    setFieldErrors(errors);
    return !hasErrors;
  };

  const handleSaveScores = () => {
    if (!validateScores()) {
      toast.error(
        "Please fill in all required fields with valid scores before finalizing"
      );
      return;
    }
    setShowConfirmation(true);
  };

  const handleConfirmSave = async () => {
    try {
      // Prepare data for database insertion
      const scoresToSave = [];

      [1, 2, 3, 4, 5].forEach((entry) => {
        const entryScores = scores[entry];
        scoresToSave.push({
          participant_number: entry,
          judge_1_score: parseFloat(entryScores.judge1) || 0,
          judge_2_score: parseFloat(entryScores.judge2) || 0,
          judge_3_score: parseFloat(entryScores.judge3) || 0,
          judge_4_score: parseFloat(entryScores.judge4) || 0,
          judge_5_score: parseFloat(entryScores.judge5) || 0,
          average_score: parseFloat(calculatedAverages[entry]) || 0,
          final_percentage: parseFloat(calculatedPercentages[entry]) || 0,
          is_locked: true,
        });
      });

      // All 5 participants are required
      if (scoresToSave.length !== 5) {
        toast.error("All 5 participants must be scored before finalizing.");
        return;
      }

      // Insert scores into database
      const { data, error } = await supabase
        .from("ms_castecrim_preliminary_scores")
        .insert(scoresToSave);

      if (error) {
        console.error("Error saving scores:", error);
        toast.error("Failed to save scores. Please try again.");
        return;
      }

      // Lock the scores after successful save
      setIsLocked(true);
      setShowConfirmation(false);

      toast.success(
        `MS.CASTECRIM Preliminary scores for ${scoresToSave.length} entries have been finalized and locked!`
      );
      console.log("MS.CASTECRIM Preliminary scores saved successfully:", data);
    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("An unexpected error occurred. Please try again.");
    }
  };

  const handleCancelSave = () => {
    setShowConfirmation(false);
  };

  return (
    <div className="p-3 sm:p-4 md:p-6">
      {isLoading ? (
        <div className="flex items-center justify-center py-8 sm:py-12">
          <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-pink-600"></div>
          <span className="ml-2 sm:ml-3 text-sm sm:text-base text-gray-600">
            Loading scores...
          </span>
        </div>
      ) : (
        <>
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                MS.CASTECRIM (PRELIMINARY PAGEANT)
              </h2>
              <div className="flex items-center text-xs sm:text-sm text-gray-500">
                {isSaving ? (
                  <div className="flex items-center">
                    <Clock className="h-3 w-3 sm:h-4 sm:w-4 mr-1 animate-spin" />
                    <span>Saving...</span>
                  </div>
                ) : lastSaved ? (
                  <div className="flex items-center">
                    <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 text-green-500" />
                    <span>
                      Saved {new Date(lastSaved).toLocaleTimeString()}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
            <p className="text-xs sm:text-sm md:text-base text-gray-600">
              Enter scores for each entry. Scores will be automatically
              calculated and auto-saved locally.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="bg-pink-50">
                  <tr>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200">
                      MISS
                    </th>
                    {judges.map((judge) => (
                      <th
                        key={judge.key}
                        className="px-1 sm:px-2 md:px-3 py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200"
                      >
                        {judge.label}
                      </th>
                    ))}
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200">
                      AVERAGE
                    </th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-gray-900 bg-gray-100">
                      40%
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {[1, 2, 3, 4, 5].map((entry) => (
                    <tr key={entry} className="hover:bg-gray-50">
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-gray-900 border-r border-gray-200">
                        {entry}
                      </td>
                      {judges.map((judge) => (
                        <td
                          key={judge.key}
                          className="px-1 sm:px-2 py-2 sm:py-3 border-r border-gray-200"
                        >
                          <div>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              className={`w-full px-1 sm:px-2 py-1 text-xs sm:text-sm border rounded focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-center placeholder-gray-400 ${
                                fieldErrors[`${entry}-${judge.key}`]
                                  ? "border-red-500 bg-red-50"
                                  : isLocked
                                  ? "border-gray-300 bg-gray-100 cursor-not-allowed"
                                  : "border-gray-300"
                              }`}
                              value={scores[entry][judge.key]}
                              onChange={(e) =>
                                handleScoreChange(
                                  entry,
                                  judge.key,
                                  e.target.value
                                )
                              }
                              placeholder="0-100"
                              title="Score range: 0-100"
                              disabled={isLocked}
                            />
                            {fieldErrors[`${entry}-${judge.key}`] && (
                              <p className="text-xs text-red-600 mt-1">
                                {fieldErrors[`${entry}-${judge.key}`]}
                              </p>
                            )}
                          </div>
                        </td>
                      ))}
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center border-r border-gray-200">
                        <div className="flex items-center justify-center">
                          <Calculator className="h-3 w-3 sm:h-4 sm:w-4 text-pink-600 mr-1" />
                          <span className="text-xs sm:text-sm font-semibold text-gray-900">
                            {calculatedAverages[entry] || "0.00"}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center bg-gray-50">
                        <div className="flex items-center justify-center">
                          <span className="text-xs sm:text-sm font-semibold text-gray-900">
                            {calculatedPercentages[entry] || "0.00"}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 sm:mt-6 flex justify-end">
            {isLocked ? (
              <div className="flex items-center px-3 sm:px-4 md:px-6 py-2 sm:py-3 bg-gray-100 text-gray-600 rounded-lg">
                <Lock className="h-4 w-4 sm:h-5 sm:w-5 mr-1 sm:mr-2" />
                <span className="text-sm sm:text-base font-medium">
                  Scores Finalized
                </span>
              </div>
            ) : (
              <button
                onClick={handleSaveScores}
                className="inline-flex items-center px-3 sm:px-4 md:px-6 py-2 sm:py-3 border border-transparent text-sm sm:text-base font-medium rounded-md shadow-sm text-white bg-secondary-600 hover:bg-secondary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary-500 transition-colors"
              >
                <Save className="h-4 w-4 sm:h-5 sm:w-5 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Finalize Scores</span>
                <span className="sm:hidden">Finalize</span>
              </button>
            )}
          </div>

          <div className="mt-4 sm:mt-6 bg-secondary-50 border border-secondary-200 rounded-lg p-3 sm:p-4">
            <h3 className="text-xs sm:text-sm font-semibold text-secondary-900 mb-2">
              Scoring Guidelines:
            </h3>
            <ul className="text-xs sm:text-sm text-secondary-800 space-y-1">
              <li>• Each judge provides a score from 0-100 for each entry</li>
              <li>• Average is calculated from all 5 judge scores</li>
              <li>• Final percentage is 40% of the average score</li>
              <li>• All scores are automatically calculated and saved</li>
            </ul>
            <div className="mt-2 sm:mt-3 p-2 bg-pink-100 rounded border border-pink-300">
              <p className="text-xs sm:text-sm font-semibold text-pink-900">
                Maximum Score: 100 points per judge
              </p>
            </div>
          </div>

          <ConfirmationModal
            isOpen={showConfirmation}
            onClose={handleCancelSave}
            onConfirm={handleConfirmSave}
            competitionType="MS.CASTECRIM (PRELIMINARY)"
          />
        </>
      )}
    </div>
  );
};

export default MsCastecrimPreliminaryScoring;
