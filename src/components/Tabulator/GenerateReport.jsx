import { useState, useEffect } from "react";
import supabase from "../../../utils/supabase";
import { toast } from "react-toastify";
import { FileText, RotateCcw } from "lucide-react";
import jsPDF from "jspdf";

const GenerateReport = () => {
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
        .from("mr_castecrim_preliminary_scores")
        .select("*")
        .order("participant_number", { ascending: true });

      if (preliminaryError) {
        console.error("Error loading preliminary scores:", preliminaryError);
        toast.error("Error loading preliminary scores");
        return;
      }

      // Fetch coronation scores
      const { data: coronation, error: coronationError } = await supabase
        .from("mr_castecrim_coronation_scores")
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
        return "MR. CASTE";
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
      // Check if data is available
      if (!preliminaryData || preliminaryData.length === 0) {
        toast.error("No preliminary data available");
        return;
      }
      
      if (!coronationData || coronationData.length === 0) {
        toast.error("No coronation data available");
        return;
      }

      // Create PDF document in portrait orientation
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Set up fonts and styles
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");

      // Helper function to add side-by-side tables
      const addSideBySideTables = (title, prelimData, coronData, startY) => {
        let y = startY;

        // Add title background (blue-green)
        doc.setFillColor(0, 100, 150);
        doc.rect(20, y, 170, 8, "F");

        // Add title text (centered)
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title, 105, y + 5.5, { align: "center" }); // Center at x=105 (middle of 20+170/2)
        y += 12;

        // Table dimensions for side-by-side layout
        const tableWidth = 82.5; // Width for each table
        const gapBetweenTables = 5; // Gap between tables
        const prelimStartX = 20;
        const coronStartX = prelimStartX + tableWidth + gapBetweenTables;
        const colWidths = [8, 12, 12, 12, 12, 12, 14.5]; // Adjusted for new table width (total = 82.5)

        // PRELIMINARY PAGEANT Table (Left side)
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        
        // Draw border around PRELIMINARY title
        const prelimTitleHeight = 6;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.rect(prelimStartX, y - 2, tableWidth, prelimTitleHeight);
        
        // Center the title text within the bordered area
        const prelimTitleText = "PRELIMINARY PAGEANT";
        const prelimTitleWidth = doc.getTextWidth(prelimTitleText);
        const prelimTitleX = prelimStartX + (tableWidth - prelimTitleWidth) / 2;
        doc.text(prelimTitleText, prelimTitleX, y + 1);
        
        y += prelimTitleHeight - 2;

        // Preliminary table headers
        const prelimHeaders = ["MALE", "J1", "J2", "J3", "J4", "J5", "AVG", "40%"];
        let x = prelimStartX;

        // Draw header row border (horizontal and vertical lines)
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(prelimStartX, y + 4, prelimStartX + tableWidth, y + 4);
        doc.line(prelimStartX, y, prelimStartX, y + 4);
        doc.line(prelimStartX + tableWidth, y, prelimStartX + tableWidth, y + 4);

        // Draw column borders for header row
        let prelimHeaderCurrentX = prelimStartX;
        prelimHeaders.forEach((header, index) => {
          if (prelimHeaderCurrentX >= 0 && y >= 0) {
            doc.line(prelimHeaderCurrentX, y, prelimHeaderCurrentX, y + 4);
          }
          prelimHeaderCurrentX += colWidths[index];
        });
        if (prelimHeaderCurrentX >= 0 && y >= 0) {
          doc.line(prelimHeaderCurrentX, y, prelimHeaderCurrentX, y + 4);
        }

        prelimHeaders.forEach((header, index) => {
          const textX = x + colWidths[index] / 2;
          const textY = y + 2.5;
          if (textX >= 0 && textY >= 0 && header) {
            doc.text(header, textX, textY, { align: "center" });
          }
          x += colWidths[index];
        });

        // Preliminary table data
        doc.setFont("helvetica", "normal");
        prelimData.forEach((dataRow, rowIndex) => {
          x = prelimStartX;
          const row = [
            dataRow[0], // MALE
            dataRow[1], // J1
            dataRow[2], // J2
            dataRow[3], // J3
            dataRow[4], // J4
            dataRow[5], // J5
            dataRow[6], // AVERAGE
            dataRow[7], // 40%
          ];

          // Draw row border
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.3);
          doc.rect(prelimStartX, y + 4 + rowIndex * 5, tableWidth, 5);

          // Draw column borders for data rows
          let prelimDataCurrentX = prelimStartX;
          prelimHeaders.forEach((header, index) => {
            if (prelimDataCurrentX >= 0 && (y + 4 + rowIndex * 5) >= 0) {
              doc.line(prelimDataCurrentX, y + 4 + rowIndex * 5, prelimDataCurrentX, y + 9 + rowIndex * 5);
            }
            prelimDataCurrentX += colWidths[index];
          });
          if (prelimDataCurrentX >= 0 && (y + 4 + rowIndex * 5) >= 0) {
            doc.line(prelimDataCurrentX, y + 4 + rowIndex * 5, prelimDataCurrentX, y + 9 + rowIndex * 5);
          }

          row.forEach((cell, index) => {
            const textX = x + colWidths[index] / 2;
            const textY = y + 6.5 + rowIndex * 5;
            if (textX >= 0 && textY >= 0 && cell !== null && cell !== undefined) {
              doc.text(cell.toString(), textX, textY, {
                align: "center",
              });
            }
            x += colWidths[index];
          });
        });

        // CORONATION Table (Right side)
        const coronTitleY = startY + 12;
        doc.setFont("helvetica", "bold");
        
        // Draw border around CORONATION title
        const coronTitleHeight = 6;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.rect(coronStartX, coronTitleY - 2, tableWidth, coronTitleHeight);
        
        // Center the title text within the bordered area
        const coronTitleText = "CORONATION";
        const coronTitleWidth = doc.getTextWidth(coronTitleText);
        const coronTitleX = coronStartX + (tableWidth - coronTitleWidth) / 2;
        doc.text(coronTitleText, coronTitleX, coronTitleY + 1);
        
        const coronHeaderStartY = coronTitleY + coronTitleHeight - 2;

        // Coronation table headers
        const coronHeaders = ["MALE", "J1", "J2", "J3", "J4", "J5", "AVG", "60%"];
        x = coronStartX;

        // Draw header row border
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(coronStartX, coronHeaderStartY + 4, coronStartX + tableWidth, coronHeaderStartY + 4);
        doc.line(coronStartX, coronHeaderStartY, coronStartX, coronHeaderStartY + 4);
        doc.line(coronStartX + tableWidth, coronHeaderStartY, coronStartX + tableWidth, coronHeaderStartY + 4);

        // Draw column borders for header row
        let coronHeaderCurrentX = coronStartX;
        coronHeaders.forEach((header, index) => {
          if (coronHeaderCurrentX >= 0 && coronHeaderStartY >= 0) {
            doc.line(coronHeaderCurrentX, coronHeaderStartY, coronHeaderCurrentX, coronHeaderStartY + 4);
          }
          coronHeaderCurrentX += colWidths[index];
        });
        if (coronHeaderCurrentX >= 0 && coronHeaderStartY >= 0) {
          doc.line(coronHeaderCurrentX, coronHeaderStartY, coronHeaderCurrentX, coronHeaderStartY + 4);
        }

        coronHeaders.forEach((header, index) => {
          const textX = x + colWidths[index] / 2;
          const textY = coronHeaderStartY + 2.5;
          if (textX >= 0 && textY >= 0 && header) {
            doc.text(header, textX, textY, { align: "center" });
          }
          x += colWidths[index];
        });

        // Coronation table data
        doc.setFont("helvetica", "normal");
        coronData.forEach((dataRow, rowIndex) => {
          x = coronStartX;
          const row = [
            dataRow[0], // MALE
            dataRow[1], // J1
            dataRow[2], // J2
            dataRow[3], // J3
            dataRow[4], // J4
            dataRow[5], // J5
            dataRow[6], // AVERAGE
            dataRow[7], // 60%
          ];

          // Draw row border
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.3);
          doc.rect(coronStartX, coronHeaderStartY + 4 + rowIndex * 5, tableWidth, 5);

          // Draw column borders for data rows
          let coronDataCurrentX = coronStartX;
          coronHeaders.forEach((header, index) => {
            if (coronDataCurrentX >= 0 && (coronHeaderStartY + 4 + rowIndex * 5) >= 0) {
              doc.line(coronDataCurrentX, coronHeaderStartY + 4 + rowIndex * 5, coronDataCurrentX, coronHeaderStartY + 9 + rowIndex * 5);
            }
            coronDataCurrentX += colWidths[index];
          });
          if (coronDataCurrentX >= 0 && (coronHeaderStartY + 4 + rowIndex * 5) >= 0) {
            doc.line(coronDataCurrentX, coronHeaderStartY + 4 + rowIndex * 5, coronDataCurrentX, coronHeaderStartY + 9 + rowIndex * 5);
          }

          row.forEach((cell, index) => {
            const textX = x + colWidths[index] / 2;
            const textY = coronHeaderStartY + 6.5 + rowIndex * 5;
            if (textX >= 0 && textY >= 0 && cell !== null && cell !== undefined) {
              doc.text(cell.toString(), textX, textY, {
                align: "center",
              });
            }
            x += colWidths[index];
          });
        });

        return y + 40;
      };

      // Helper function to add summary table with borders
      const addSummaryTable = (title, headers, data, startY) => {
        let y = startY;

        // Add title background (blue-green)
        doc.setFillColor(0, 100, 150);
        doc.rect(20, y, 170, 8, "F");

        // Add title text (centered)
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title, 105, y + 5.5, { align: "center" }); // Center at x=105 (middle of 20+170/2)
        y += 12;

        // Add table headers with borders
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        const colWidths = [18, 28, 28, 28, 28, 35];
        let x = 20;

        // Draw header row border
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(20, y + 4, 20 + 170, y + 4);
        doc.line(20, y, 20, y + 4);
        doc.line(20 + 170, y, 20 + 170, y + 4);

        // Draw column borders for header row
        let headerCurrentX = 20;
        headers.forEach((header, index) => {
          doc.line(headerCurrentX, y, headerCurrentX, y + 4);
          headerCurrentX += colWidths[index];
        });
        doc.line(headerCurrentX, y, headerCurrentX, y + 4);

        headers.forEach((header, index) => {
          doc.text(header, x + colWidths[index] / 2, y + 2.5, { align: "center" });
          x += colWidths[index];
        });

        y += 5;

        // Add table data with borders
        doc.setFont("helvetica", "normal");
        data.forEach((row, rowIndex) => {
          x = 20;
          
          // Draw row border
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.3);
          doc.rect(20, y + 4 + rowIndex * 5, 170, 5);

          // Draw column borders for data rows
          let dataCurrentX = 20;
          headers.forEach((header, index) => {
            doc.line(dataCurrentX, y + 4 + rowIndex * 5, dataCurrentX, y + 9 + rowIndex * 5);
            dataCurrentX += colWidths[index];
          });
          doc.line(dataCurrentX, y + 4 + rowIndex * 5, dataCurrentX, y + 9 + rowIndex * 5);

          row.forEach((cell, index) => {
            const alignment = index === 0 ? "left" : "center";
            const isBold = index >= 3; // TOTAL, RANKING, TITLE columns are bold
            if (isBold) {
              doc.setFont("helvetica", "bold");
            } else {
              doc.setFont("helvetica", "normal");
            }
            doc.text(cell.toString(), x + colWidths[index] / 2, y + 6.5 + rowIndex * 5, {
              align: alignment,
            });
            x += colWidths[index];
          });
        });

        return y + 40;
      };

      let currentY = 10;

      // Add main title at the top
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("MR. CASTECRIM", 20, currentY);
      currentY += 15;

      // Prepare data for side-by-side tables
      const preliminaryTableData = preliminaryData.map((participant) => {
        try {
          const average = calculateAverage([
            participant.judge_1_score,
            participant.judge_2_score,
            participant.judge_3_score,
            participant.judge_4_score,
            participant.judge_5_score,
          ]);
          const percentage = (average / 100) * 40;

          return [
            participant.participant_number || 0,
            (participant.judge_1_score || 0).toFixed(2),
            (participant.judge_2_score || 0).toFixed(2),
            (participant.judge_3_score || 0).toFixed(2),
            (participant.judge_4_score || 0).toFixed(2),
            (participant.judge_5_score || 0).toFixed(2),
            average.toFixed(2),
            percentage.toFixed(2) + "%",
          ];
        } catch (error) {
          console.error("Error processing preliminary data for participant:", participant, error);
          return [0, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00%"];
        }
      });

      const coronationTableData = coronationData.map((participant) => {
        try {
          const average = calculateAverage([
            participant.judge_1_score,
            participant.judge_2_score,
            participant.judge_3_score,
            participant.judge_4_score,
            participant.judge_5_score,
          ]);
          const percentage = (average / 100) * 60;

          return [
            participant.participant_number || 0,
            (participant.judge_1_score || 0).toFixed(2),
            (participant.judge_2_score || 0).toFixed(2),
            (participant.judge_3_score || 0).toFixed(2),
            (participant.judge_4_score || 0).toFixed(2),
            (participant.judge_5_score || 0).toFixed(2),
            average.toFixed(2),
            percentage.toFixed(2) + "%",
          ];
        } catch (error) {
          console.error("Error processing coronation data for participant:", participant, error);
          return [0, "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00%"];
        }
      });

      // Add side-by-side tables
      try {
        currentY = addSideBySideTables(
          "MR. CASTECRIM SCORING",
          preliminaryTableData,
          coronationTableData,
          currentY
        );
      } catch (error) {
        console.error("Error generating side-by-side tables:", error);
        toast.error("Error generating tables");
        return;
      }

      // Preliminary Coronation Summary Table
      const summaryHeaders = [
        "MALE",
        "PRELIMINARY\n40%",
        "CORONATION\n60%",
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
        "FINAL RESULTS",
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
      const fileName = `MR_CASTECRIM_Report_${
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              MR. CASTECRIM Report
            </h1>
            <p className="text-gray-600">
              Comprehensive scoring report with preliminary and coronation
              results
            </p>
          </div>
          <button
            onClick={handleGenerateReport}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Detailed Tables - Side by Side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
          {/* Preliminary Pageant Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-blue-600">
              <h2 className="text-xl font-bold text-white">
                PRELIMINARY PAGEANT
              </h2>
              <h3 className="text-lg font-semibold text-white">
                MR. CASTECRIM
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MALE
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
            <div className="p-4 border-b bg-blue-600">
              <h2 className="text-xl font-bold text-white">CORONATION</h2>
              <h3 className="text-lg font-semibold text-white">
                MR. CASTECRIM
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MALE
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
      {/* Final Results Table - Full Width */}
      <div className="bg-white rounded-lg shadow-sm border mb-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 border-r">
                  MALE
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                  PRELIMINARY<br />
                  <span className="text-xs font-normal">40%</span>
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-r">
                  CORONATION<br />
                  <span className="text-xs font-normal">60%</span>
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

      {/* Refresh Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={loadReportData}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Refresh Report
        </button>
      </div>
    </div>
  );
};

export default GenerateReport;
