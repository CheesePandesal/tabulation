import { useState, useEffect } from "react";
import supabase from "../../../utils/supabase";
import { toast } from "react-toastify";
import { FileText, RotateCcw } from "lucide-react";
import jsPDF from "jspdf";

const GenerateMsCastecrimReport = () => {
  const [preliminaryData, setPreliminaryData] = useState([]);
  const [coronationData, setCoronationData] = useState([]);
  const [combinedData, setCombinedData] = useState([]);
  const [judges, setJudges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReportData();
  }, []);

  const loadReportData = async () => {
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

      // Fetch preliminary scores
      const { data: preliminary, error: preliminaryError } = await supabase
        .from("ms_castecrim_preliminary_scores")
        .select("*")
        .order("participant_number", { ascending: true });

      if (preliminaryError) {
        console.error("Error loading preliminary scores:", preliminaryError);
        toast.error("Error loading preliminary scores");
        return;
      }

      // Fetch coronation scores
      const { data: coronation, error: coronationError } = await supabase
        .from("ms_castecrim_coronation_scores")
        .select("*")
        .order("participant_number", { ascending: true });

      if (coronationError) {
        console.error("Error loading coronation scores:", coronationError);
        toast.error("Error loading coronation scores");
        return;
      }

      setPreliminaryData(preliminary || []);

      // Process coronation data - group by participant and organize by judge
      const processedCoronation = [];
      for (let i = 1; i <= 5; i++) {
        const participantData = {
          participant_number: i,
          judge_1_score: null,
          judge_2_score: null,
          judge_3_score: null,
          judge_4_score: null,
          judge_5_score: null,
          average_score: 0,
          final_percentage: 0,
        };

        // Find all coronation scores for this participant
        const participantScores =
          coronation?.filter((c) => c.participant_number === i) || [];

        if (participantScores.length > 0) {
          // Sort by created_at and map to judge columns in order
          const sortedScores = participantScores.sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          );

          // Map scores to judge columns based on creation order
          sortedScores.forEach((score, index) => {
            if (index < 5) {
              // Only map first 5 scores
              participantData[`judge_${index + 1}_score`] =
                score.total_score || 0;
            }
          });

          // Calculate average and percentage
          const scores = [
            participantData.judge_1_score,
            participantData.judge_2_score,
            participantData.judge_3_score,
            participantData.judge_4_score,
            participantData.judge_5_score,
          ].filter((score) => score !== null && score !== undefined);

          participantData.average_score =
            scores.length > 0
              ? scores.reduce((sum, score) => sum + score, 0) / scores.length
              : 0;
          participantData.final_percentage = participantData.average_score;
        }

        processedCoronation.push(participantData);
      }

      setCoronationData(processedCoronation);

      // Combine data by participant_number
      const combined = [];
      for (let i = 1; i <= 5; i++) {
        const prelim = preliminary?.find((p) => p.participant_number === i);
        const coron = processedCoronation.find(
          (c) => c.participant_number === i
        );

        if (prelim && coron) {
          const total = prelim.final_percentage + coron.final_percentage;
          combined.push({
            participant_number: i,
            preliminary_40: prelim.final_percentage,
            coronation_60: coron.final_percentage,
            total: total,
            preliminary_data: prelim,
            coronation_data: coron,
          });
        }
      }

      // Sort by total score (descending) and assign rankings and titles
      combined.sort((a, b) => b.total - a.total);
      combined.forEach((participant, index) => {
        participant.ranking = index + 1;
        participant.title = getTitle(index + 1);
      });

      setCombinedData(combined);
    } catch (error) {
      console.error("Error loading report data:", error);
      toast.error("Error loading report data");
    } finally {
      setLoading(false);
    }
  };

  const getTitle = (ranking) => {
    switch (ranking) {
      case 1:
        return "MS. CASTE";
      case 2:
        return "1st Runner Up";
      case 3:
        return "2nd Runner Up";
      case 4:
        return "3rd Runner Up";
      case 5:
        return "4th Runner Up";
      default:
        return "";
    }
  };

  const calculateAverage = (scores) => {
    const validScores = scores.filter(
      (score) => score !== null && score !== undefined && score > 0
    );
    if (validScores.length === 0) return 0;
    return (
      validScores.reduce((sum, score) => sum + score, 0) / validScores.length
    );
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

      // Helper function to add table
      const addTable = (title, subtitle, headers, data, startY) => {
        let y = startY;

        // Add title background (blue-green)
        doc.setFillColor(0, 100, 150);
        doc.rect(20, y, 170, 8, "F");

        // Add title text
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text(title, 25, y + 5.5);

        if (subtitle) {
          doc.text(subtitle, 160, y + 5.5);
        }

        y += 12;

        // Add table headers
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");

        const colWidths = [18, 22, 22, 22, 22, 22, 28, 22];
        let x = 20;

        headers.forEach((header, index) => {
          doc.text(header, x + colWidths[index] / 2, y, { align: "center" });
          x += colWidths[index];
        });

        y += 5;

        // Add table data
        doc.setFont("helvetica", "normal");
        data.forEach((row) => {
          x = 20;
          row.forEach((cell, index) => {
            const alignment = index === 0 ? "left" : "center";
            doc.text(cell.toString(), x + colWidths[index] / 2, y, {
              align: alignment,
            });
            x += colWidths[index];
          });
          y += 5;
        });

        return y + 3;
      };

      // Helper function to add summary table
      const addSummaryTable = (title, headers, data, startY) => {
        let y = startY;

        // Add title background (blue-green)
        doc.setFillColor(0, 100, 150);
        doc.rect(20, y, 170, 8, "F");

        // Add title text
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text(title, 25, y + 5.5);
        y += 12;

        // Add table headers
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        const colWidths = [18, 28, 28, 28, 28, 35];
        let x = 20;

        headers.forEach((header, index) => {
          doc.text(header, x + colWidths[index] / 2, y, { align: "center" });
          x += colWidths[index];
        });

        y += 5;

        // Add table data
        doc.setFont("helvetica", "normal");
        data.forEach((row) => {
          x = 20;
          row.forEach((cell, index) => {
            const alignment = index === 0 ? "left" : "center";
            const isBold = index >= 3; // TOTAL, RANKING, TITLE columns are bold
            if (isBold) {
              doc.setFont("helvetica", "bold");
            } else {
              doc.setFont("helvetica", "normal");
            }
            doc.text(cell.toString(), x + colWidths[index] / 2, y, {
              align: alignment,
            });
            x += colWidths[index];
          });
          y += 5;
        });

        return y + 3;
      };

      let currentY = 10;

      // Add main title at the top
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("MS. CASTECRIM", 20, currentY);
      currentY += 15;

      // PRELIMINARY PAGEANT Table
      const preliminaryHeaders = [
        "MISS",
        "JUDGE 1",
        "JUDGE 2",
        "JUDGE 3",
        "JUDGE 4",
        "JUDGE 5",
        "AVERAGE",
        "40%",
      ];
      const preliminaryTableData = preliminaryData.map((participant) => {
        const average = calculateAverage([
          participant.judge_1_score,
          participant.judge_2_score,
          participant.judge_3_score,
          participant.judge_4_score,
          participant.judge_5_score,
        ]);
        const percentage = (average / 100) * 40;

        return [
          participant.participant_number,
          (participant.judge_1_score || 0).toFixed(2),
          (participant.judge_2_score || 0).toFixed(2),
          (participant.judge_3_score || 0).toFixed(2),
          (participant.judge_4_score || 0).toFixed(2),
          (participant.judge_5_score || 0).toFixed(2),
          average.toFixed(2),
          percentage.toFixed(2) + "%",
        ];
      });

      currentY = addTable(
        "PRELIMINARY PAGEANT",
        "",
        preliminaryHeaders,
        preliminaryTableData,
        currentY
      );

      // CORONATION Table
      const coronationHeaders = [
        "MISS",
        "JUDGE 1",
        "JUDGE 2",
        "JUDGE 3",
        "JUDGE 4",
        "JUDGE 5",
        "AVERAGE",
        "60%",
      ];
      const coronationTableData = coronationData.map((participant) => {
        const average = calculateAverage([
          participant.judge_1_score,
          participant.judge_2_score,
          participant.judge_3_score,
          participant.judge_4_score,
          participant.judge_5_score,
        ]);
        const percentage = (average / 100) * 60;

        return [
          participant.participant_number,
          (participant.judge_1_score || 0).toFixed(2),
          (participant.judge_2_score || 0).toFixed(2),
          (participant.judge_3_score || 0).toFixed(2),
          (participant.judge_4_score || 0).toFixed(2),
          (participant.judge_5_score || 0).toFixed(2),
          average.toFixed(2),
          percentage.toFixed(2) + "%",
        ];
      });

      currentY = addTable(
        "CORONATION",
        "",
        coronationHeaders,
        coronationTableData,
        currentY
      );

      // Preliminary Coronation Summary Table
      const summaryHeaders = [
        "MISS",
        "40%",
        "60%",
        "TOTAL",
        "RANKING",
        "TITLE",
      ];
      const summaryTableData = combinedData.map((participant) => [
        participant.participant_number,
        participant.preliminary_40.toFixed(2) + "%",
        participant.coronation_60.toFixed(2) + "%",
        participant.total.toFixed(2) + "%",
        participant.ranking,
        participant.title,
      ]);

      currentY = addSummaryTable(
        "Preliminary Coronation",
        summaryHeaders,
        summaryTableData,
        currentY
      );

      // Add Official Tabulators section
      currentY += 5;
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

      // Add judge signature lines (without label) - 3 per row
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
      const fileName = `MS_CASTECRIM_Report_${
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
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
              MS. CASTECRIM Report
            </h1>
            <p className="text-gray-600">
              Comprehensive scoring report with preliminary and coronation
              results
            </p>
          </div>
          <button
            onClick={handleGenerateReport}
            className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors duration-200 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side - Summary Table */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b">
            <h2 className="text-xl font-bold text-gray-900">
              Preliminary Coronation
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 border-r">
                    MISS
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                    40%
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                    60%
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                    TOTAL
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                    RANKING
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">
                    TITLE
                  </th>
                </tr>
              </thead>
              <tbody>
                {combinedData.map((participant) => (
                  <tr
                    key={participant.participant_number}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 border-r">
                      {participant.participant_number}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 text-center border-r">
                      {participant.preliminary_40.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 text-center border-r">
                      {participant.coronation_60.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-center border-r">
                      {participant.total.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-center border-r">
                      {participant.ranking}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-center">
                      {participant.title}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side - Detailed Tables */}
        <div className="space-y-6">
          {/* Preliminary Pageant Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h2 className="text-xl font-bold text-white">
                PRELIMINARY PAGEANT
              </h2>
              <h3 className="text-lg font-semibold text-white">
                MS. CASTECRIM
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-pink-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MISS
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
                    <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                      AVERAGE
                    </th>
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      40%
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {preliminaryData.map((participant) => {
                    const average = calculateAverage([
                      participant.judge_1_score,
                      participant.judge_2_score,
                      participant.judge_3_score,
                      participant.judge_4_score,
                      participant.judge_5_score,
                    ]);
                    const percentage = (average / 100) * 40;

                    return (
                      <tr
                        key={participant.participant_number}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_1_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_2_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_3_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_4_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_5_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center border-r">
                          {average.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {percentage.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Coronation Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h2 className="text-xl font-bold text-white">CORONATION</h2>
              <h3 className="text-lg font-semibold text-white">
                MS. CASTECRIM
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-pink-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MISS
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
                    <th className="px-3 py-2 text-center text-sm font-semibold border-r">
                      AVERAGE
                    </th>
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      60%
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {coronationData.map((participant) => {
                    const average = calculateAverage([
                      participant.judge_1_score,
                      participant.judge_2_score,
                      participant.judge_3_score,
                      participant.judge_4_score,
                      participant.judge_5_score,
                    ]);
                    const percentage = (average / 100) * 60;

                    return (
                      <tr
                        key={participant.participant_number}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_1_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_2_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_3_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_4_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_5_score || 0}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center border-r">
                          {average.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {percentage.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Refresh Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={loadReportData}
          className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors duration-200 flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Refresh Report
        </button>
      </div>
    </div>
  );
};

export default GenerateMsCastecrimReport;
