import { useState, useEffect } from "react";
import supabase from "../../../utils/supabase";
import { toast } from "react-toastify";
import { FileText, RotateCcw } from "lucide-react";
import jsPDF from "jspdf";

const Awards = () => {
  const [mrData, setMrData] = useState([]);
  const [msData, setMsData] = useState([]);
  const [judges, setJudges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAwardsData();
  }, []);

  const loadAwardsData = async () => {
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

      // Fetch MR. CASTECRIM coronation scores
      const { data: mrCoronation, error: mrError } = await supabase
        .from("mr_castecrim_coronation_scores")
        .select("*")
        .order("participant_number", { ascending: true });

      if (mrError) {
        console.error("Error loading MR coronation scores:", mrError);
        toast.error("Error loading MR coronation scores");
        return;
      }

      // Fetch MS. CASTECRIM coronation scores
      const { data: msCoronation, error: msError } = await supabase
        .from("ms_castecrim_coronation_scores")
        .select("*")
        .order("participant_number", { ascending: true });

      if (msError) {
        console.error("Error loading MS coronation scores:", msError);
        toast.error("Error loading MS coronation scores");
        return;
      }

      // Process MR data - group by participant and organize by judge using production_score
      const processedMrData = [];
      for (let i = 1; i <= 5; i++) {
        const participantData = {
          participant_number: i,
          judge_1_score: null,
          judge_2_score: null,
          judge_3_score: null,
          judge_4_score: null,
          judge_5_score: null,
          total_score: 0,
          // Professional Wear scores
          professional_wear_judge_1: null,
          professional_wear_judge_2: null,
          professional_wear_judge_3: null,
          professional_wear_judge_4: null,
          professional_wear_judge_5: null,
          professional_wear_total: 0,
          // Formal Wear scores
          formal_wear_judge_1: null,
          formal_wear_judge_2: null,
          formal_wear_judge_3: null,
          formal_wear_judge_4: null,
          formal_wear_judge_5: null,
          formal_wear_total: 0,
          // Q&A scores
          qa_judge_1: null,
          qa_judge_2: null,
          qa_judge_3: null,
          qa_judge_4: null,
          qa_judge_5: null,
          qa_total: 0,
        };

        // Find all coronation scores for this participant
        const participantScores =
          mrCoronation?.filter((c) => c.participant_number === i) || [];

        if (participantScores.length > 0) {
          // Sort by created_at and map to judge columns in order
          const sortedScores = participantScores.sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          );

          // Map all scores to judge columns based on creation order
          sortedScores.forEach((score, index) => {
            if (index < 5) {
              // Only map first 5 scores
              participantData[`judge_${index + 1}_score`] = `${
                score.production_score || 0
              }%`;
              participantData[`professional_wear_judge_${index + 1}`] = `${
                score.professional_wear_score || 0
              }%`;
              participantData[`formal_wear_judge_${index + 1}`] = `${
                score.formal_wear_score || 0
              }%`;
              participantData[`qa_judge_${index + 1}`] = `${
                score.qa_score || 0
              }%`;
            }
          });

          // Calculate total scores for each category
          const productionScores = [
            participantData.judge_1_score,
            participantData.judge_2_score,
            participantData.judge_3_score,
            participantData.judge_4_score,
            participantData.judge_5_score,
          ].filter((score) => score !== null && score !== undefined);

          const professionalWearScores = [
            participantData.professional_wear_judge_1,
            participantData.professional_wear_judge_2,
            participantData.professional_wear_judge_3,
            participantData.professional_wear_judge_4,
            participantData.professional_wear_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          const formalWearScores = [
            participantData.formal_wear_judge_1,
            participantData.formal_wear_judge_2,
            participantData.formal_wear_judge_3,
            participantData.formal_wear_judge_4,
            participantData.formal_wear_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          const qaScores = [
            participantData.qa_judge_1,
            participantData.qa_judge_2,
            participantData.qa_judge_3,
            participantData.qa_judge_4,
            participantData.qa_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          participantData.total_score = productionScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
          participantData.professional_wear_total =
            professionalWearScores.reduce(
              (sum, score) => sum + parseFloat(score.replace("%", "")),
              0
            );
          participantData.formal_wear_total = formalWearScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
          participantData.qa_total = qaScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
        }

        processedMrData.push(participantData);
      }

      // Process MS data - group by participant and organize by judge using production_score
      const processedMsData = [];
      for (let i = 1; i <= 5; i++) {
        const participantData = {
          participant_number: i,
          judge_1_score: null,
          judge_2_score: null,
          judge_3_score: null,
          judge_4_score: null,
          judge_5_score: null,
          total_score: 0,
          // Professional Wear scores
          professional_wear_judge_1: null,
          professional_wear_judge_2: null,
          professional_wear_judge_3: null,
          professional_wear_judge_4: null,
          professional_wear_judge_5: null,
          professional_wear_total: 0,
          // Formal Wear scores
          formal_wear_judge_1: null,
          formal_wear_judge_2: null,
          formal_wear_judge_3: null,
          formal_wear_judge_4: null,
          formal_wear_judge_5: null,
          formal_wear_total: 0,
          // Q&A scores
          qa_judge_1: null,
          qa_judge_2: null,
          qa_judge_3: null,
          qa_judge_4: null,
          qa_judge_5: null,
          qa_total: 0,
        };

        // Find all coronation scores for this participant
        const participantScores =
          msCoronation?.filter((c) => c.participant_number === i) || [];

        if (participantScores.length > 0) {
          // Sort by created_at and map to judge columns in order
          const sortedScores = participantScores.sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          );

          // Map all scores to judge columns based on creation order
          sortedScores.forEach((score, index) => {
            if (index < 5) {
              // Only map first 5 scores
              participantData[`judge_${index + 1}_score`] = `${
                score.production_score || 0
              }%`;
              participantData[`professional_wear_judge_${index + 1}`] = `${
                score.professional_wear_score || 0
              }%`;
              participantData[`formal_wear_judge_${index + 1}`] = `${
                score.formal_wear_score || 0
              }%`;
              participantData[`qa_judge_${index + 1}`] = `${
                score.qa_score || 0
              }%`;
            }
          });

          // Calculate total scores for each category
          const productionScores = [
            participantData.judge_1_score,
            participantData.judge_2_score,
            participantData.judge_3_score,
            participantData.judge_4_score,
            participantData.judge_5_score,
          ].filter((score) => score !== null && score !== undefined);

          const professionalWearScores = [
            participantData.professional_wear_judge_1,
            participantData.professional_wear_judge_2,
            participantData.professional_wear_judge_3,
            participantData.professional_wear_judge_4,
            participantData.professional_wear_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          const formalWearScores = [
            participantData.formal_wear_judge_1,
            participantData.formal_wear_judge_2,
            participantData.formal_wear_judge_3,
            participantData.formal_wear_judge_4,
            participantData.formal_wear_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          const qaScores = [
            participantData.qa_judge_1,
            participantData.qa_judge_2,
            participantData.qa_judge_3,
            participantData.qa_judge_4,
            participantData.qa_judge_5,
          ].filter((score) => score !== null && score !== undefined);

          participantData.total_score = productionScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
          participantData.professional_wear_total =
            professionalWearScores.reduce(
              (sum, score) => sum + parseFloat(score.replace("%", "")),
              0
            );
          participantData.formal_wear_total = formalWearScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
          participantData.qa_total = qaScores.reduce(
            (sum, score) => sum + parseFloat(score.replace("%", "")),
            0
          );
        }

        processedMsData.push(participantData);
      }

      setMrData(processedMrData);
      setMsData(processedMsData);
    } catch (error) {
      console.error("Error loading awards data:", error);
      toast.error("Error loading awards data");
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

      // Helper function to add award table
      const addAwardTable = (title, mrData, msData, startY) => {
        let y = startY;

        // Add title background (purple)
        doc.setFillColor(128, 0, 128);
        doc.rect(20, y, 170, 8, "F");

        // Add title text (centered)
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title, 105, y + 5.5, { align: "center" }); // Center at x=105 (middle of 20+170/2)
        y += 12;

        // Table dimensions for side-by-side layout - extend to full background width
        const totalBackgroundWidth = 170; // Full background width
        const tableWidth = 82.5; // Width for each table (increased to use extra space from reduced gap)
        const gapBetweenTables = 5; // Gap between MR and MS tables (reduced from 10mm)
        const mrStartX = 20;
        const msStartX = mrStartX + tableWidth + gapBetweenTables; // Position MS table with gap
        const colWidths = [8, 12, 12, 12, 12, 12, 14.5]; // Adjusted for new table width (total = 82.5)

        // MR. CASTECRIM Table (Left side)
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        
        // Draw border around MR. CASTECRIM title
        const mrTitleHeight = 6;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.rect(mrStartX, y - 2, tableWidth, mrTitleHeight);
        
        // Center the title text within the bordered area
        const mrTitleText = "MR. CASTECRIM";
        const mrTitleWidth = doc.getTextWidth(mrTitleText);
        const mrTitleX = mrStartX + (tableWidth - mrTitleWidth) / 2;
        doc.text(mrTitleText, mrTitleX, y + 1);
        
        y += mrTitleHeight - 2; // Move down to start of header row (no gap, account for title box border)

        // MR table headers
        const mrHeaders = [
          "MR",
          "J1",
          "J2",
          "J3",
          "J4",
          "J5",
          "TOTAL",
        ];
        let x = mrStartX;

        // Draw header row border (horizontal and vertical lines)
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        // Bottom border
        doc.line(mrStartX, y + 4, mrStartX + tableWidth, y + 4);
        // Left border
        doc.line(mrStartX, y, mrStartX, y + 4);
        // Right border
        doc.line(mrStartX + tableWidth, y, mrStartX + tableWidth, y + 4);

        // Draw column borders for header row
        let mrHeaderCurrentX = mrStartX;
        mrHeaders.forEach((header, index) => {
          // Draw vertical line for each column
          doc.line(mrHeaderCurrentX, y, mrHeaderCurrentX, y + 4);
          mrHeaderCurrentX += colWidths[index];
        });
        // Draw final vertical line
        doc.line(mrHeaderCurrentX, y, mrHeaderCurrentX, y + 4);

        mrHeaders.forEach((header, index) => {
          doc.text(header, x + colWidths[index] / 2, y + 2.5, { align: "center" });
          x += colWidths[index];
        });

        // MR table data
        doc.setFont("helvetica", "normal");
        mrData.forEach((participant, rowIndex) => {
          x = mrStartX;

          // Check if this participant is the winner
          const isWinner =
            mrData.length > 0 &&
            participant.total_score ===
              Math.max(...mrData.map((p) => p.total_score));

          const row = [
            participant.participant_number,
            participant.judge_1_score || "0%",
            participant.judge_2_score || "0%",
            participant.judge_3_score || "0%",
            participant.judge_4_score || "0%",
            participant.judge_5_score || "0%",
            participant.total_score + "%",
          ];

          // Highlight winner with background color FIRST
          if (isWinner) {
            doc.setFillColor(200, 200, 255); // Light blue background
            doc.rect(mrStartX, y + 4 + rowIndex * 5, tableWidth, 5, "F");
          }

          // Draw row border AFTER background
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.3);
          doc.rect(mrStartX, y + 4 + rowIndex * 5, tableWidth, 5);

          // Draw column borders for data rows AFTER background
          let mrDataCurrentX = mrStartX;
          mrHeaders.forEach((header, index) => {
            // Draw vertical line for each column
            doc.line(mrDataCurrentX, y + 4 + rowIndex * 5, mrDataCurrentX, y + 9 + rowIndex * 5);
            mrDataCurrentX += colWidths[index];
          });
          // Draw final vertical line
          doc.line(mrDataCurrentX, y + 4 + rowIndex * 5, mrDataCurrentX, y + 9 + rowIndex * 5);

          row.forEach((cell, index) => {
            if (isWinner) {
              doc.setFont("helvetica", "bold");
            } else {
              doc.setFont("helvetica", "normal");
            }
            doc.text(cell.toString(), x + colWidths[index] / 2, y + 6.5 + rowIndex * 5, {
              align: "center",
            });
            x += colWidths[index];
          });
        });

        // MS. CASTECRIM Table (Right side)
        // Use the same y position as MR. CASTECRIM title
        const msTitleY = startY + 12; // Same as MR. CASTECRIM title
        doc.setFont("helvetica", "bold");
        
        // Draw border around MS. CASTECRIM title
        const msTitleHeight = 6;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.rect(msStartX, msTitleY - 2, tableWidth, msTitleHeight);
        
        // Center the title text within the bordered area
        const msTitleText = "MS. CASTECRIM";
        const msTitleWidth = doc.getTextWidth(msTitleText);
        const msTitleX = msStartX + (tableWidth - msTitleWidth) / 2;
        doc.text(msTitleText, msTitleX, msTitleY + 1);
        
        // Calculate the exact position where header should start (bottom of title box)
        const msHeaderStartY = msTitleY + msTitleHeight - 2;

        // MS table headers
        const msHeaders = [
          "MISS",
          "J1",
          "J2",
          "J3",
          "J4",
          "J5",
          "TOTAL",
        ];
        x = msStartX;

        // Use the calculated position for MS headers
        const msHeaderY = msHeaderStartY;
        
        // Draw header row border (horizontal and vertical lines)
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        // Bottom border
        doc.line(msStartX, msHeaderY + 4, msStartX + tableWidth, msHeaderY + 4);
        // Left border
        doc.line(msStartX, msHeaderY, msStartX, msHeaderY + 4);
        // Right border
        doc.line(msStartX + tableWidth, msHeaderY, msStartX + tableWidth, msHeaderY + 4);

        // Draw column borders for header row
        let msHeaderCurrentX = msStartX;
        msHeaders.forEach((header, index) => {
          // Draw vertical line for each column
          doc.line(msHeaderCurrentX, msHeaderY, msHeaderCurrentX, msHeaderY + 4);
          msHeaderCurrentX += colWidths[index];
        });
        // Draw final vertical line
        doc.line(msHeaderCurrentX, msHeaderY, msHeaderCurrentX, msHeaderY + 4);

        msHeaders.forEach((header, index) => {
          doc.text(header, x + colWidths[index] / 2, msHeaderY + 2.5, { align: "center" });
          x += colWidths[index];
        });

        // MS table data
        doc.setFont("helvetica", "normal");
        msData.forEach((participant, rowIndex) => {
          x = msStartX;

          // Check if this participant is the winner
          const isWinner =
            msData.length > 0 &&
            participant.total_score ===
              Math.max(...msData.map((p) => p.total_score));

          const row = [
            participant.participant_number,
            participant.judge_1_score || "0%",
            participant.judge_2_score || "0%",
            participant.judge_3_score || "0%",
            participant.judge_4_score || "0%",
            participant.judge_5_score || "0%",
            participant.total_score + "%",
          ];

          // Highlight winner with background color FIRST
          if (isWinner) {
            doc.setFillColor(255, 200, 255); // Light pink background
            doc.rect(msStartX, msHeaderY + 4 + rowIndex * 5, tableWidth, 5, "F");
          }

          // Draw row border AFTER background
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.3);
          doc.rect(msStartX, msHeaderY + 4 + rowIndex * 5, tableWidth, 5);

          // Draw column borders for data rows AFTER background
          let msDataCurrentX = msStartX;
          msHeaders.forEach((header, index) => {
            // Draw vertical line for each column
            doc.line(msDataCurrentX, msHeaderY + 4 + rowIndex * 5, msDataCurrentX, msHeaderY + 9 + rowIndex * 5);
            msDataCurrentX += colWidths[index];
          });
          // Draw final vertical line
          doc.line(msDataCurrentX, msHeaderY + 4 + rowIndex * 5, msDataCurrentX, msHeaderY + 9 + rowIndex * 5);

          row.forEach((cell, index) => {
            if (isWinner) {
              doc.setFont("helvetica", "bold");
            } else {
              doc.setFont("helvetica", "normal");
            }
            doc.text(cell.toString(), x + colWidths[index] / 2, msHeaderY + 6.5 + rowIndex * 5, {
              align: "center",
            });
            x += colWidths[index];
          });
        });

        return y + 40; // Adjusted spacing for side-by-side layout
      };

      let currentY = 10;

      // Add main title at the top
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("AWARDS REPORT", 20, currentY);
      currentY += 15;

      // BEST IN PRODUCTION
      const productionMrData = mrData.map((p) => ({
        ...p,
        total_score: p.total_score,
      }));
      const productionMsData = msData.map((p) => ({
        ...p,
        total_score: p.total_score,
      }));
      currentY = addAwardTable(
        "BEST IN PRODUCTION",
        productionMrData,
        productionMsData,
        currentY
      );

      // BEST IN PROFESSIONAL WEAR
      const professionalMrData = mrData.map((p) => ({
        ...p,
        total_score: p.professional_wear_total,
      }));
      const professionalMsData = msData.map((p) => ({
        ...p,
        total_score: p.professional_wear_total,
      }));
      currentY = addAwardTable(
        "BEST IN PROFESSIONAL WEAR",
        professionalMrData,
        professionalMsData,
        currentY
      );

      // Check if we need a new page for the remaining awards
      if (currentY > 200) {
        doc.addPage();
        currentY = 20;
      }

      // BEST IN FORMAL WEAR
      const formalMrData = mrData.map((p) => ({
        ...p,
        total_score: p.formal_wear_total,
      }));
      const formalMsData = msData.map((p) => ({
        ...p,
        total_score: p.formal_wear_total,
      }));
      currentY = addAwardTable(
        "BEST IN FORMAL WEAR",
        formalMrData,
        formalMsData,
        currentY
      );

      // Check if we need a new page for Q&A
      if (currentY > 200) {
        doc.addPage();
        currentY = 20;
      }

      // BEST IN ARTICULATE (Q&A)
      const qaMrData = mrData.map((p) => ({
        ...p,
        total_score: p.qa_total,
      }));
      const qaMsData = msData.map((p) => ({
        ...p,
        total_score: p.qa_total,
      }));
      currentY = addAwardTable(
        "BEST IN ARTICULATE (Q&A)",
        qaMrData,
        qaMsData,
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
      const fileName = `AWARDS_Report_${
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">AWARDS</h1>
            <p className="text-gray-600">
              Various awards for MR. and MS. CASTECRIM participants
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

      {/* BEST IN PRODUCTION */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          BEST IN PRODUCTION
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MR. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-blue-600">
              <h2 className="text-xl font-bold text-white">MR. CASTE CRIM</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MR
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
                  {mrData.map((participant) => {
                    const isWinner =
                      mrData.length > 0 &&
                      participant.total_score ===
                        Math.max(...mrData.map((p) => p.total_score));

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-blue-100 border-2 border-blue-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_1_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_2_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_3_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_4_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_5_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.total_score}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MS. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h2 className="text-xl font-bold text-white">MS. CASTE CRIM</h2>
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
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {msData.map((participant) => {
                    const isWinner =
                      msData.length > 0 &&
                      participant.total_score ===
                        Math.max(...msData.map((p) => p.total_score));

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-pink-100 border-2 border-pink-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_1_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_2_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_3_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_4_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.judge_5_score || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.total_score}%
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

      {/* BEST IN PROFESSIONAL WEAR */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          BEST IN PROFESSIONAL WEAR
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MR. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-blue-600">
              <h3 className="text-xl font-bold text-white">MR. CASTE CRIM</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MR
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
                  {mrData.map((participant) => {
                    const isWinner =
                      mrData.length > 0 &&
                      participant.professional_wear_total ===
                        Math.max(
                          ...mrData.map((p) => p.professional_wear_total || 0)
                        );

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-blue-100 border-2 border-blue-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.professional_wear_total || 0}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MS. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h3 className="text-xl font-bold text-white">MS. CASTE CRIM</h3>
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
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {msData.map((participant) => {
                    const isWinner =
                      msData.length > 0 &&
                      participant.professional_wear_total ===
                        Math.max(
                          ...msData.map((p) => p.professional_wear_total || 0)
                        );

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-pink-100 border-2 border-pink-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.professional_wear_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.professional_wear_total || 0}%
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

      {/* BEST IN FORMAL WEAR */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          BEST IN FORMAL WEAR
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MR. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-blue-600">
              <h3 className="text-xl font-bold text-white">MR. CASTE CRIM</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MR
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
                  {mrData.map((participant) => {
                    const isWinner =
                      mrData.length > 0 &&
                      participant.formal_wear_total ===
                        Math.max(
                          ...mrData.map((p) => p.formal_wear_total || 0)
                        );

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-blue-100 border-2 border-blue-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.formal_wear_total || 0}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MS. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h3 className="text-xl font-bold text-white">MS. CASTE CRIM</h3>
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
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {msData.map((participant) => {
                    const isWinner =
                      msData.length > 0 &&
                      participant.formal_wear_total ===
                        Math.max(
                          ...msData.map((p) => p.formal_wear_total || 0)
                        );

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-pink-100 border-2 border-pink-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.formal_wear_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.formal_wear_total || 0}%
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

      {/* BEST IN ARTICULATE (Q&A) */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          BEST IN ARTICULATE (Q&A)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MR. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-blue-600">
              <h3 className="text-xl font-bold text-white">MR. CASTE CRIM</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="px-3 py-2 text-left text-sm font-semibold border-r">
                      MR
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
                  {mrData.map((participant) => {
                    const isWinner =
                      mrData.length > 0 &&
                      participant.qa_total ===
                        Math.max(...mrData.map((p) => p.qa_total || 0));

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-blue-100 border-2 border-blue-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.qa_total || 0}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MS. CASTECRIM Table */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b bg-pink-600">
              <h3 className="text-xl font-bold text-white">MS. CASTE CRIM</h3>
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
                    <th className="px-3 py-2 text-center text-sm font-semibold">
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {msData.map((participant) => {
                    const isWinner =
                      msData.length > 0 &&
                      participant.qa_total ===
                        Math.max(...msData.map((p) => p.qa_total || 0));

                    return (
                      <tr
                        key={participant.participant_number}
                        className={`border-b hover:bg-gray-50 ${
                          isWinner
                            ? "bg-pink-100 border-2 border-pink-300 font-semibold"
                            : ""
                        }`}
                      >
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r">
                          {participant.participant_number}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_1 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_2 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_3 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_4 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900 text-center border-r">
                          {participant.qa_judge_5 || "0%"}
                        </td>
                        <td className="px-3 py-2 text-sm font-semibold text-gray-900 text-center">
                          {participant.qa_total || 0}%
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
          onClick={loadAwardsData}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200 flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Refresh Awards
        </button>
      </div>
    </div>
  );
};

export default Awards;
