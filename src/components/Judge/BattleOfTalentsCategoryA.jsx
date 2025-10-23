import { useState, useEffect } from "react";
import { Save, Calculator, Lock, CheckCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import supabase from "../../../utils/supabase";
import ConfirmationModal from "./ConfirmationModal";

const BattleOfTalentsCategoryA = () => {
  const { user } = useAuth();
  const [scores, setScores] = useState({
    1: {
      mastery: "",
      choreography: "",
      originality: "",
      stagePresence: "",
      overallImpact: "",
    },
    2: {
      mastery: "",
      choreography: "",
      originality: "",
      stagePresence: "",
      overallImpact: "",
    },
    3: {
      mastery: "",
      choreography: "",
      originality: "",
      stagePresence: "",
      overallImpact: "",
    },
    4: {
      mastery: "",
      choreography: "",
      originality: "",
      stagePresence: "",
      overallImpact: "",
    },
    5: {
      mastery: "",
      choreography: "",
      originality: "",
      stagePresence: "",
      overallImpact: "",
    },
  });

  const [calculatedTotals, setCalculatedTotals] = useState({});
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
        const localStorageKey = `battle_talents_a_scores_${user.id}`;
        const savedScores = localStorage.getItem(localStorageKey);

        if (savedScores) {
          const parsedScores = JSON.parse(savedScores);
          setScores(parsedScores.scores);
          setCalculatedTotals(parsedScores.calculatedTotals);
          setLastSaved(parsedScores.lastSaved);
        }

        // Then load from Supabase
        const { data, error } = await supabase
          .from("battle_of_talents_category_a_scores")
          .select("*")
          .eq("judge_id", user.id)
          .order("entry_number");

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
              loadedScores[row.entry_number] = {
                mastery: row.mastery_score.toString(),
                choreography: row.choreography_score.toString(),
                originality: row.originality_score.toString(),
                stagePresence: row.stage_presence_score.toString(),
                overallImpact: row.overall_impact_score.toString(),
              };
            });
            setScores(loadedScores);

            // Calculate totals for loaded scores
            const calculatedTotals = {};
            Object.keys(loadedScores).forEach((entry) => {
              const entryScores = loadedScores[entry];
              const total = categories.reduce((sum, cat) => {
                const score = parseFloat(entryScores[cat.key]) || 0;
                return sum + score;
              }, 0);
              calculatedTotals[entry] = total.toFixed(2);
            });
            setCalculatedTotals(calculatedTotals);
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

  const categories = [
    { key: "mastery", label: "Mastery", weight: 30 },
    { key: "choreography", label: "Choreography", weight: 30 },
    { key: "originality", label: "Originality", weight: 20 },
    { key: "stagePresence", label: "Stage Presence", weight: 10 },
    { key: "overallImpact", label: "Over-all Impact", weight: 10 },
  ];

  // Auto-save to localStorage
  const saveToLocalStorage = (scoresData, calculatedTotalsData) => {
    if (!user) return;

    setIsSaving(true);
    const localStorageKey = `battle_talents_a_scores_${user.id}`;
    const saveData = {
      scores: scoresData,
      calculatedTotals: calculatedTotalsData,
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

  const handleScoreChange = (entry, category, value) => {
    if (isLocked) return; // Prevent editing when locked

    const numValue = parseFloat(value) || 0;

    // Find the category to get its weight
    const categoryInfo = categories.find((cat) => cat.key === category);
    const maxScore = categoryInfo ? categoryInfo.weight : 100;

    // Validate that the score doesn't exceed the category weight
    if (numValue > maxScore) {
      return; // Don't update if score exceeds maximum
    }

    const newScores = {
      ...scores,
      [entry]: {
        ...scores[entry],
        [category]: value,
      },
    };

    setScores(newScores);

    // Clear field error when user starts typing
    const fieldKey = `${entry}-${category}`;
    if (fieldErrors[fieldKey]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldKey];
        return newErrors;
      });
    }

    // Calculate total for this entry
    const entryScores = {
      ...scores[entry],
      [category]: value,
    };

    const total = categories.reduce((sum, cat) => {
      const score = parseFloat(entryScores[cat.key]) || 0;
      return sum + score;
    }, 0);

    const newCalculatedTotals = {
      ...calculatedTotals,
      [entry]: total.toFixed(2),
    };

    setCalculatedTotals(newCalculatedTotals);

    // Auto-save to localStorage
    saveToLocalStorage(newScores, newCalculatedTotals);
  };

  const validateScores = () => {
    const errors = {};
    let hasErrors = false;
    let hasAnyInput = false;

    // Check each entry's scores
    [1, 2, 3, 4, 5].forEach((entry) => {
      const entryScores = scores[entry];
      const hasEntryInput = Object.values(entryScores).some(
        (score) => score && score.trim() !== ""
      );

      if (hasEntryInput) {
        hasAnyInput = true;
        // Only validate if this entry has at least one input
        categories.forEach((category) => {
          const fieldKey = `${entry}-${category.key}`;
          const score = entryScores[category.key];

          if (!score || score.trim() === "") {
            errors[fieldKey] = `${category.label} score is required`;
            hasErrors = true;
          }
        });
      }
    });

    if (!hasAnyInput) {
      toast.error(
        "Please enter scores for at least one entry before finalizing"
      );
      return false;
    }

    setFieldErrors(errors);
    return !hasErrors;
  };

  const handleSaveScores = () => {
    if (!validateScores()) {
      toast.error(
        "Please fill in all required fields before finalizing scores"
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
        const hasEntryInput = Object.values(entryScores).some(
          (score) => score && score.trim() !== ""
        );

        if (hasEntryInput) {
          scoresToSave.push({
            entry_number: entry,
            mastery_score: parseFloat(entryScores.mastery) || 0,
            choreography_score: parseFloat(entryScores.choreography) || 0,
            originality_score: parseFloat(entryScores.originality) || 0,
            stage_presence_score: parseFloat(entryScores.stagePresence) || 0,
            overall_impact_score: parseFloat(entryScores.overallImpact) || 0,
            judge_id: user.id,
            is_locked: true,
          });
        }
      });

      // Only insert if there are scores to save
      if (scoresToSave.length === 0) {
        toast.error("No scores to save. Please enter at least one entry.");
        return;
      }

      // Insert scores into database
      const { data, error } = await supabase
        .from("battle_of_talents_category_a_scores")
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
        `Battle of Talents Category A scores for ${scoresToSave.length} entries have been finalized and locked!`
      );
      console.log(
        "Battle of Talents Category A scores saved successfully:",
        data
      );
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
          <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-purple-600"></div>
          <span className="ml-2 sm:ml-3 text-sm sm:text-base text-gray-600">
            Loading scores...
          </span>
        </div>
      ) : (
        <>
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center justify-between mb-1 sm:mb-2">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                Dolphin's Got Talent - CATEGORY A: Club Representative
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
              calculated based on category weights and auto-saved locally.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200">
                      ENTRY
                    </th>
                    {categories.map((category) => (
                      <th
                        key={category.key}
                        className="px-1 sm:px-2 md:px-3 py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200"
                      >
                        <div className="hidden sm:block">{category.label}</div>
                        <div className="sm:hidden text-xs">
                          {category.label.split(" ")[0]}
                        </div>
                        <div className="text-xs text-gray-500 font-normal">
                          ({category.weight}%)
                        </div>
                      </th>
                    ))}
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-gray-900">
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {[1, 2, 3, 4, 5].map((entry) => (
                    <tr key={entry} className="hover:bg-gray-50">
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-gray-900 border-r border-gray-200">
                        {entry}
                      </td>
                      {categories.map((category) => (
                        <td
                          key={category.key}
                          className="px-1 sm:px-2 py-2 sm:py-3 border-r border-gray-200"
                        >
                          <div>
                            <input
                              type="number"
                              min="0"
                              max={category.weight}
                              step="0.1"
                              className={`w-full px-1 sm:px-2 py-1 text-xs sm:text-sm border rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center placeholder-gray-400 ${
                                fieldErrors[`${entry}-${category.key}`]
                                  ? "border-red-500 bg-red-50"
                                  : isLocked
                                  ? "border-gray-300 bg-gray-100 cursor-not-allowed"
                                  : "border-gray-300"
                              }`}
                              value={scores[entry][category.key]}
                              onChange={(e) =>
                                handleScoreChange(
                                  entry,
                                  category.key,
                                  e.target.value
                                )
                              }
                              placeholder={`0-${category.weight}`}
                              title={`Maximum score: ${category.weight}`}
                              disabled={isLocked}
                            />
                            {fieldErrors[`${entry}-${category.key}`] && (
                              <p className="text-xs text-red-600 mt-1">
                                {fieldErrors[`${entry}-${category.key}`]}
                              </p>
                            )}
                          </div>
                        </td>
                      ))}
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center">
                        <div className="flex items-center justify-center">
                          <Calculator className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600 mr-1" />
                          <span className="text-xs sm:text-sm font-semibold text-gray-900">
                            {calculatedTotals[entry] || "0.00"}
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
                className="inline-flex items-center px-3 sm:px-4 md:px-6 py-2 sm:py-3 border border-transparent text-sm sm:text-base font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors"
              >
                <Save className="h-4 w-4 sm:h-5 sm:w-5 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Finalize Scores</span>
                <span className="sm:hidden">Finalize</span>
              </button>
            )}
          </div>

          <div className="mt-4 sm:mt-6 bg-purple-50 border border-purple-200 rounded-lg p-3 sm:p-4">
            <h3 className="text-xs sm:text-sm font-semibold text-purple-900 mb-2">
              Scoring Guidelines:
            </h3>
            <ul className="text-xs sm:text-sm text-purple-800 space-y-1">
              <li>
                • Mastery: 30% weight - Technical skill and execution (Max: 30
                points)
              </li>
              <li>
                • Choreography: 30% weight - Dance composition and creativity
                (Max: 30 points)
              </li>
              <li>
                • Originality: 20% weight - Unique and innovative performance
                (Max: 20 points)
              </li>
              <li>
                • Stage Presence: 10% weight - Confidence and charisma (Max: 10
                points)
              </li>
              <li>
                • Over-all Impact: 10% weight - Overall impression and effect
                (Max: 10 points)
              </li>
            </ul>
            <div className="mt-2 sm:mt-3 p-2 bg-purple-100 rounded border border-purple-300">
              <p className="text-xs sm:text-sm font-semibold text-purple-900">
                Maximum Total Score: 100%
              </p>
            </div>
          </div>

          <ConfirmationModal
            isOpen={showConfirmation}
            onClose={handleCancelSave}
            onConfirm={handleConfirmSave}
            competitionType="BATTLE OF TALENTS - CATEGORY A"
          />
        </>
      )}
    </div>
  );
};

export default BattleOfTalentsCategoryA;
