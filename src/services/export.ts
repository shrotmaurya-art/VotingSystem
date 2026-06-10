import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';


/**
 * Captures the target DOM element and exports it to a PDF.
 */
export async function exportToPDF(): Promise<void> {
  const element = document.getElementById('results-capture-area');
  if (!element) {
    throw new Error('Results capture area not found.');
  }

  // Use html2canvas to capture the element
  const canvas = await html2canvas(element, {
    scale: 2, // higher resolution
    useCORS: true, // required for capturing external or base64 images properly if needed
    backgroundColor: '#F5F0E8', // Match page background
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  
  // A4 dimensions: 210 x 297 mm
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

  const dateString = new Date().toISOString().split('T')[0];
  pdf.save(`EVM_Results_${dateString}.pdf`);
}

import type { Election } from '../types/index';
import type { HouseTally } from './analysis';

/**
 * Creates and downloads an Excel file containing candidate and house results.
 */
export function exportToExcel(
  houseTallies: HouseTally[],
  election: Election
): void {
  const wb = XLSX.utils.book_new();

  // Create one sheet per house
  houseTallies.forEach((tally) => {
    const candidateData = tally.candidates.map((c, index) => {
      const isWinner = index === 0 && c.voteCount > 0 ? '✓ WINNER' : '';
      const percentage = tally.totalVotes > 0 
        ? ((c.voteCount / tally.totalVotes) * 100).toFixed(1) + '%' 
        : '0.0%';

      return {
        Rank: index + 1,
        'Candidate Name': c.name,
        Position: c.position,
        Votes: c.voteCount,
        Percentage: percentage,
        Winner: isWinner,
      };
    });

    // Add a total row at the bottom
    candidateData.push({
      Rank: '' as any,
      'Candidate Name': `TOTAL VOTES IN THIS HOUSE: ${tally.totalVotes}`,
      Position: '',
      Votes: '' as any,
      Percentage: '',
      Winner: '',
    });

    const ws = XLSX.utils.json_to_sheet(candidateData);
    
    // Ensure sheet name is valid (max 31 chars, no illegal chars)
    const safeSheetName = tally.house.name.replace(/[\\/*?:[\]]/g, '').substring(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  });

  // Create Summary Sheet
  const totalVotesCast = election.totalVotes || 0;
  const summaryData = houseTallies.map((tally) => {
    const percentage = totalVotesCast > 0 
      ? ((tally.totalVotes / totalVotesCast) * 100).toFixed(1) + '%' 
      : '0.0%';

    return {
      House: tally.house.name,
      Winner: tally.winner ? tally.winner.name : 'No Winner',
      'Winning Votes': tally.winner ? tally.winner.voteCount : 0,
      'Total Votes': tally.totalVotes,
      '%': percentage,
    };
  });

  summaryData.push({
    House: 'GRAND TOTAL',
    Winner: '',
    'Winning Votes': '' as any,
    'Total Votes': totalVotesCast,
    '%': '100%',
  });

  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  const dateString = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `EVM_Results_${dateString}.xlsx`);
}
