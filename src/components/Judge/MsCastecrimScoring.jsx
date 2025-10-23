import { useState, useEffect } from "react";
import { Save, Calculator, Lock, Eye, CheckCircle, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import supabase from "../../../utils/supabase";
import ConfirmationModal from "./ConfirmationModal";

const MsCastecrimScoring = () => {
  const { user } = useAuth();
  const [scores, setScores] = useState({
    1: {
      production: "",
      professionalWear: "",
      formalWear: "",
      qa: "",
      beauty: "",
    },
    2: {
      production: "",
      professionalWear: "",
      formalWear: "",
      qa: "",
      beauty: "",
    },
    3: {
      production: "",
      professionalWear: "",
      formalWear: "",
      qa: "",
      beauty: "",
    },
    4: {
      production: "",
      professionalWear: "",
      formalWear: "",
      qa: "",
      beauty: "",
    },
    5: {
      production: "",
      professionalWear: "",
      formalWear: "",
      qa: "",
      beauty: "",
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
        const localStorageKey = `ms_castecrim_scores_${user.id}`;
        const savedScores = localStorage.getItem(localStorageKey);

        if (savedScores) {
          const parsedScores = JSON.parse(savedScores);
          setScores(parsedScores.scores);
          setCalculatedTotals(parsedScores.calculatedTotals);
          setLastSaved(parsedScores.lastSaved);
        }

        // Then load from Supabase
        const { data, error } = await supabase
          .from("ms_castecrim_coronation_scores")
          .select("*")
          .eq("judge_id", user.id)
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
                production: row.production_score.toString(),
                professionalWear: row.professional_wear_score.toString(),
                formalWear: row.formal_wear_score.toString(),
                qa: row.qa_score.toString(),
                beauty: row.beauty_score.toString(),
              };
            });
            setScores(loadedScores);

            // Calculate totals for loaded scores
            const calculatedTotals = {};
            Object.keys(loadedScores).forEach((participant) => {
              const participantScores = loadedScores[participant];
              const total = categories.reduce((sum, cat) => {
                const score = parseFloat(participantScores[cat.key]) || 0;
                return sum + score;
              }, 0);
              calculatedTotals[participant] = total.toFixed(2);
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
    { key: "production", label: "Production", weight: 25 },
    { key: "professionalWear", label: "Professional Wear", weight: 15 },
    { key: "formalWear", label: "Formal Wear", weight: 20 },
    { key: "qa", label: "Question and Answer", weight: 15 },
    { key: "beauty", label: "Beauty of Face and Physique", weight: 25 },
  ];

  // Auto-save to localStorage
  const saveToLocalStorage = (scoresData, calculatedTotalsData) => {
    if (!user) return;

    setIsSaving(true);
    const localStorageKey = `ms_castecrim_scores_${user.id}`;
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

  const handleScoreChange = (participant, category, value) => {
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
      [participant]: {
        ...scores[participant],
        [category]: value,
      },
    };

    setScores(newScores);

    // Clear field error when user starts typing
    const fieldKey = `${participant}-${category}`;
    if (fieldErrors[fieldKey]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldKey];
        return newErrors;
      });
    }

    // Calculate total for this participant
    const participantScores = {
      ...scores[participant],
      [category]: value,
    };

    const total = categories.reduce((sum, cat) => {
      const score = parseFloat(participantScores[cat.key]) || 0;
      return sum + score; // Use raw scores since they're already in percentage format
    }, 0);

    const newCalculatedTotals = {
      ...calculatedTotals,
      [participant]: total.toFixed(2),
    };

    setCalculatedTotals(newCalculatedTotals);

    // Auto-save to localStorage
    saveToLocalStorage(newScores, newCalculatedTotals);
  };

  const validateScores = () => {
    const errors = {};
    let hasErrors = false;

    // Check each participant's scores
    [1, 2, 3, 4, 5].forEach((participant) => {
      categories.forEach((category) => {
        const fieldKey = `${participant}-${category.key}`;
        const score = scores[participant][category.key];

        if (!score || score.trim() === "") {
          errors[fieldKey] = `${category.label} score is required`;
          hasErrors = true;
        }
      });
    });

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

      [1, 2, 3, 4, 5].forEach((participant) => {
        const participantScores = scores[participant];
        scoresToSave.push({
          participant_number: participant,
          production_score: parseFloat(participantScores.production) || 0,
          professional_wear_score:
            parseFloat(participantScores.professionalWear) || 0,
          formal_wear_score: parseFloat(participantScores.formalWear) || 0,
          qa_score: parseFloat(participantScores.qa) || 0,
          beauty_score: parseFloat(participantScores.beauty) || 0,
          judge_id: user.id,
          is_locked: true,
        });
      });

      // Insert scores into database
      const { data, error } = await supabase
        .from("ms_castecrim_coronation_scores")
        .insert(scoresToSave);

      if (error) {
        console.error("Error saving scores:", error);
        toast.error("Failed to save scores. Please try again.");
        return;
      }

      // Lock the scores after successful save
      setIsLocked(true);
      setShowConfirmation(false);

      toast.success("MS.CASTECRIM scores have been finalized and locked!");
      console.log("MS.CASTECRIM scores saved successfully:", data);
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
                MS.CASTECRIM (CORONATION) 2025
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
              Enter scores for each participant. Scores will be automatically
              calculated based on category weights and auto-saved locally.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-semibold text-gray-900 border-r border-gray-200">
                      MISS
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
                  {[1, 2, 3, 4, 5].map((participant) => (
                    <tr key={participant} className="hover:bg-gray-50">
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-gray-900 border-r border-gray-200">
                        {participant}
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
                              className={`w-full px-1 sm:px-2 py-1 text-xs sm:text-sm border rounded focus:ring-2 focus:ring-success-500 focus:border-transparent text-center placeholder-gray-400 ${
                                fieldErrors[`${participant}-${category.key}`]
                                  ? "border-red-500 bg-red-50"
                                  : isLocked
                                  ? "border-gray-300 bg-gray-100 cursor-not-allowed"
                                  : "border-gray-300"
                              }`}
                              value={scores[participant][category.key]}
                              onChange={(e) =>
                                handleScoreChange(
                                  participant,
                                  category.key,
                                  e.target.value
                                )
                              }
                              placeholder={`0-${category.weight}`}
                              title={`Maximum score: ${category.weight}`}
                              disabled={isLocked}
                            />
                            {fieldErrors[`${participant}-${category.key}`] && (
                              <p className="text-xs text-red-600 mt-1">
                                {fieldErrors[`${participant}-${category.key}`]}
                              </p>
                            )}
                          </div>
                        </td>
                      ))}
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center">
                        <div className="flex items-center justify-center">
                          <Calculator className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 mr-1" />
                          <span className="text-xs sm:text-sm font-semibold text-gray-900">
                            {calculatedTotals[participant] || "0.00"}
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
              <li>
                • Production: 25% weight - Overall performance and stage
                presence (Max: 25 points)
              </li>
              <li>
                • Professional Wear: 15% weight - Business attire presentation
                (Max: 15 points)
              </li>
              <li>
                • Formal Wear: 20% weight - Evening wear presentation (Max: 20
                points)
              </li>
              <li>
                • Question and Answer: 15% weight - Communication skills and
                intelligence (Max: 15 points)
              </li>
              <li>
                • Beauty of Face and Physique: 25% weight - Physical appearance
                and poise (Max: 25 points)
              </li>
            </ul>
            <div className="mt-2 sm:mt-3 p-2 bg-pink-100 rounded border border-pink-300">
              <p className="text-xs sm:text-sm font-semibold text-pink-900">
                Maximum Total Score: 100%
              </p>
            </div>
          </div>

          <ConfirmationModal
            isOpen={showConfirmation}
            onClose={handleCancelSave}
            onConfirm={handleConfirmSave}
            competitionType="MS.CASTECRIM"
          />
        </>
      )}
    </div>
  );
};

export default MsCastecrimScoring;
