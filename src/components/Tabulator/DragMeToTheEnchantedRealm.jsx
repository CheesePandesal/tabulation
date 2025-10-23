import { useState, useEffect } from "react";
import supabase from "../../../utils/supabase";
import { toast } from "react-toastify";
import { Trophy, Medal, Award, RotateCcw, FileText } from "lucide-react";
import jsPDF from "jspdf";

const DragMeToTheEnchantedRealm = () => {
  const [dragData, setDragData] = useState([]);
  const [judges, setJudges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDragData();
  }, []);

  const loadDragData = async () => {
    try {
      setLoading(true);

      // Fetch judges
      const { data: judgesData, error: judgesError } = await supabase
        .from("users")
        .select("id, first_name, middle_initial, last_name")
        .eq("role", "Judge")
        .order("created_at", { ascending: true });

      if (judgesError) {
        console.error("Error loading judges:", judgesError);
        toast.error("Error loading judges");
        return;
      }

      setJudges(judgesData || []);

      // Fetch DRAG scores
      const { data: dragScores, error: dragError } = await supabase
        .from("drag_scores")
        .select("*")
        .order("entry_number", { ascending: true });

      if (dragError) {
        console.error("Error loading DRAG scores:", dragError);
        toast.error("Error loading DRAG scores");
        return;
      }

      // Process DRAG data - group by entry and organize by judge
      const processedDragData = [];
      for (let i = 1; i <= 5; i++) {
        const entryData = {
          entry_number: i,
          judge_1_score: null,
          judge_2_score: null,
          judge_3_score: null,
          judge_4_score: null,
          judge_5_score: null,
          total_score: 0,
        };

        // Find all scores for this entry
        const entryScores =
          dragScores?.filter((s) => s.entry_number === i) || [];

        if (entryScores.length > 0) {
          // Sort by created_at and map to judge columns in order
          const sortedScores = entryScores.sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          );

          // Map scores to judge columns based on creation order
          sortedScores.forEach((score, index) => {
            if (index < 5) {
              // Only map first 5 scores
              const totalScore =
                (score.mastery_score || 0) +
                (score.expression_emotion_score || 0) +
                (score.creativity_score || 0) +
                (score.stage_presence_score || 0) +
                (score.overall_impact_score || 0);

              entryData[`judge_${index + 1}_score`] = `${totalScore.toFixed(
                2
              )}`;
            }
          });

          // Calculate total score
          const scores = [
            entryData.judge_1_score,
            entryData.judge_2_score,
            entryData.judge_3_score,
            entryData.judge_4_score,
            entryData.judge_5_score,
          ].filter((score) => score !== null && score !== undefined);

          entryData.total_score = scores.reduce(
            (sum, score) => sum + parseFloat(score),
            0
          );
        }

        processedDragData.push(entryData);
      }

      // Sort by total score to determine rankings
      const sortedData = processedDragData.sort(
        (a, b) => b.total_score - a.total_score
      );

      // Add rankings
      const rankedData = sortedData.map((entry, index) => {
        let ranking = "";
        if (index === 0) ranking = "CHAMPION";
        else if (index === 1) ranking = "1ST RUNNER UP";
        else if (index === 2) ranking = "2ND RUNNER UP";
        else ranking = `${index + 1}TH PLACE`;

        return {
          ...entry,
          ranking,
          position: index + 1,
        };
      });

      setDragData(rankedData);
    } catch (error) {
      console.error("Error loading DRAG data:", error);
      toast.error("Error loading DRAG data");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = () => {
    try {
      // Create PDF document in portrait orientation
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Set up fonts and styles
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");

      let currentY = 10;

      // Add main title at the top
      doc.text("DRAG ME TO THE ENCHANTED REALM", 20, currentY);
      currentY += 15;

      // Add winners section
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("WINNERS", 20, currentY);
      currentY += 10;

      // Add winner cards - same layout as web UI
      if (dragData.length > 0) {
        // 1st Runner Up (left)
        if (dragData[1]) {
          const runnerUp1 = dragData[1];
          doc.setFillColor(240, 240, 240); // Light gray background
          doc.rect(20, currentY, 50, 25, "F");
          doc.setTextColor(0, 0, 0);
          doc.setFontSize(12);
          doc.setFont("helvetica", "bold");
          doc.text("1ST RUNNER UP", 45, currentY + 8, { align: "center" });
          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          doc.text(`Entry #${runnerUp1.entry_number}`, 45, currentY + 12, {
            align: "center",
          });
          doc.setFontSize(14);
          doc.setFont("helvetica", "bold");
          doc.text(runnerUp1.total_score.toFixed(2), 45, currentY + 18, {
            align: "center",
          });
          doc.setFontSize(8);
          doc.setFont("helvetica", "normal");
          doc.text("Total Score", 45, currentY + 22, { align: "center" });
        }

        // Champion (center)
        const champion = dragData[0];
        doc.setFillColor(255, 255, 200); // Light yellow background
        doc.rect(80, currentY, 50, 25, "F"); // Center position
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("CHAMPION", 105, currentY + 8, { align: "center" });
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(`Entry #${champion.entry_number}`, 105, currentY + 12, {
          align: "center",
        });
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(champion.total_score.toFixed(2), 105, currentY + 18, {
          align: "center",
        });
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text("Total Score", 105, currentY + 22, { align: "center" });

        // 2nd Runner Up (right)
        if (dragData[2]) {
          const runnerUp2 = dragData[2];
          doc.setFillColor(255, 220, 200); // Light orange background
          doc.rect(140, currentY, 50, 25, "F");
          doc.setTextColor(0, 0, 0);
          doc.setFontSize(12);
          doc.setFont("helvetica", "bold");
          doc.text("2ND RUNNER UP", 165, currentY + 8, { align: "center" });
          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          doc.text(`Entry #${runnerUp2.entry_number}`, 165, currentY + 12, {
            align: "center",
          });
          doc.setFontSize(14);
          doc.setFont("helvetica", "bold");
          doc.text(runnerUp2.total_score.toFixed(2), 165, currentY + 18, {
            align: "center",
          });
          doc.setFontSize(8);
          doc.setFont("helvetica", "normal");
          doc.text("Total Score", 165, currentY + 22, { align: "center" });
        }

        currentY += 35;
      }

      // Add complete rankings table
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("COMPLETE RANKINGS", 20, currentY);
      currentY += 10;

      // Add table headers
      doc.setFillColor(128, 0, 128); // Purple background
      doc.rect(20, currentY, 170, 8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");

      const headers = [
        "RANK",
        "ENTRY",
        "JUDGE 1",
        "JUDGE 2",
        "JUDGE 3",
        "JUDGE 4",
        "JUDGE 5",
        "TOTAL",
      ];
      const colWidths = [15, 15, 20, 20, 20, 20, 20, 20];
      let x = 20;

      headers.forEach((header, index) => {
        doc.text(header, x + colWidths[index] / 2, currentY + 5, {
          align: "center",
        });
        x += colWidths[index];
      });

      currentY += 12;

      // Add table data
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      dragData.forEach((entry) => {
        x = 20;

        // Highlight top 3 winners
        const isWinner = entry.position <= 3;
        if (isWinner) {
          doc.setFillColor(240, 200, 255); // Light purple background
          doc.rect(20, currentY - 3, 150, 5, "F");
        }

        const row = [
          entry.position,
          entry.entry_number,
          entry.judge_1_score || "0.00",
          entry.judge_2_score || "0.00",
          entry.judge_3_score || "0.00",
          entry.judge_4_score || "0.00",
          entry.judge_5_score || "0.00",
          entry.total_score.toFixed(2),
        ];

        row.forEach((cell, index) => {
          const alignment = index < 2 ? "left" : "center";
          if (isWinner) {
            doc.setFont("helvetica", "bold");
          } else {
            doc.setFont("helvetica", "normal");
          }
          doc.text(cell.toString(), x + colWidths[index] / 2, currentY, {
            align: alignment,
          });
          x += colWidths[index];
        });
        currentY += 5;
      });

      // Add Official Tabulators section
      currentY += 10;
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(
        "Fernando Jose R. Bautista / Jake Vincent R. Casugay",
        20,
        currentY
      );
      currentY += 8;
      doc.setFont("helvetica", "normal");
      doc.text("Official Tabulators", 20, currentY);

      // Add judge signature lines - 3 per row
      currentY += 15;
      const judgesToShow = judges.slice(0, 5);
      const judgesPerRow = 3;

      for (let i = 0; i < judgesToShow.length; i += judgesPerRow) {
        const rowJudges = judgesToShow.slice(i, i + judgesPerRow);
        let x = 20;

        rowJudges.forEach((judge, rowIndex) => {
          const globalIndex = i + rowIndex;
          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          const fullName = `${judge.first_name} ${judge.middle_initial}. ${judge.last_name}`;
          doc.text(fullName, x, currentY);
          doc.text(`Judge ${globalIndex + 1}`, x, currentY + 4);
          x += 60; // Space between judges in the same row
        });

        currentY += 12; // Move to next row
      }

      // Save the PDF
      const fileName = `DRAG_ME_TO_THE_ENCHANTED_REALM_Report_${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      doc.save(fileName);

      toast.success("PDF report generated and downloaded successfully!");
    } catch (error) {
      console.error("Error generating PDF report:", error);
      toast.error("Error generating PDF report");
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              DRAG ME TO THE ENCHANTED REALM
            </h1>
            <p className="text-gray-600">
              Final rankings and results for DRAG ME TO THE ENCHANTED REALM
              competition
            </p>
          </div>
          <button
            onClick={handleGenerateReport}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Winners Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Trophy className="h-6 w-6 text-yellow-600" />
          WINNERS
        </h2>
        <div className="flex flex-col md:flex-row items-center justify-center gap-6">
          {/* 1ST RUNNER UP */}
          {dragData[1] && (
            <div className="order-1 md:order-1">
              {(() => {
                const entry = dragData[1];
                return (
                  <div className="rounded-lg shadow-lg p-6 text-center bg-gray-50 border-gray-300 border-2">
                    <div className="flex items-center justify-center mb-2">
                      <Medal className="h-8 w-8 text-gray-600" />
                    </div>
                    <div className="text-lg font-bold mb-2 text-gray-800">
                      {entry.ranking}
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      Entry #{entry.entry_number}
                    </div>
                    <div className="text-2xl font-bold mb-2 text-gray-600">
                      {entry.total_score.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-500">Total Score</div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* CHAMPION */}
          {dragData[0] && (
            <div className="order-2 md:order-2">
              {(() => {
                const entry = dragData[0];
                return (
                  <div className="rounded-lg shadow-lg p-6 text-center bg-yellow-50 border-yellow-300 border-2 transform scale-110">
                    <div className="flex items-center justify-center mb-2">
                      <Trophy className="h-8 w-8 text-yellow-600" />
                    </div>
                    <div className="text-lg font-bold mb-2 text-yellow-800">
                      {entry.ranking}
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      Entry #{entry.entry_number}
                    </div>
                    <div className="text-2xl font-bold mb-2 text-yellow-600">
                      {entry.total_score.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-500">Total Score</div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 2ND RUNNER UP */}
          {dragData[2] && (
            <div className="order-3 md:order-3">
              {(() => {
                const entry = dragData[2];
                return (
                  <div className="rounded-lg shadow-lg p-6 text-center bg-orange-50 border-orange-300 border-2">
                    <div className="flex items-center justify-center mb-2">
                      <Award className="h-8 w-8 text-orange-600" />
                    </div>
                    <div className="text-lg font-bold mb-2 text-orange-800">
                      {entry.ranking}
                    </div>
                    <div className="text-sm text-gray-600 mb-2">
                      Entry #{entry.entry_number}
                    </div>
                    <div className="text-2xl font-bold mb-2 text-orange-600">
                      {entry.total_score.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-500">Total Score</div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Complete Rankings Table */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Award className="h-6 w-6 text-purple-600" />
          COMPLETE RANKINGS
        </h2>
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b bg-purple-600">
            <h3 className="text-xl font-bold text-white">
              DRAG ME TO THE ENCHANTED REALM
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-purple-600 text-white">
                  <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                    RANK
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                    ENTRY
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                    JUDGE 1
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                    JUDGE 2
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                    JUDGE 3
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                    JUDGE 4
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                    JUDGE 5
                  </th>
                  <th className="px-3 py-2 text-center text-sm font-semibold">
                    TOTAL
                  </th>
                </tr>
              </thead>
              <tbody>
                {dragData.map((entry) => {
                  const isWinner = entry.position <= 3;

                  return (
                    <tr
                      key={entry.entry_number}
                      className={`border-b hover:bg-gray-50 ${
                        isWinner
                          ? "bg-purple-50 border-2 border-purple-200 font-semibold"
                          : ""
                      }`}
                    >
                      <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                        <span
                          className={`px-2 py-1 rounded text-xs font-bold ${
                            entry.position === 1
                              ? "bg-yellow-200 text-yellow-800"
                              : entry.position === 2
                              ? "bg-gray-200 text-gray-800"
                              : entry.position === 3
                              ? "bg-orange-200 text-orange-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {entry.position}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                        {entry.entry_number}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                        {entry.judge_1_score || "0.00"}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                        {entry.judge_2_score || "0.00"}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                        {entry.judge_3_score || "0.00"}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                        {entry.judge_4_score || "0.00"}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                        {entry.judge_5_score || "0.00"}
                      </td>
                      <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                        {entry.total_score.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Refresh Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={loadDragData}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200 flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Refresh Results
        </button>
      </div>
    </div>
  );
};

export default DragMeToTheEnchantedRealm;
