import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { Candidate, House, Election } from '../types/index';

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

/**
 * Creates and downloads an Excel file containing candidate and house results.
 */
export function exportToExcel(
  candidates: Candidate[],
  houses: House[],
  election: Election
): void {
  const totalVotes = Math.max(election.totalVotes || 1, 1);

  // Sheet 1: Candidate Results
  const candidateData = candidates
    .sort((a, b) => b.voteCount - a.voteCount)
    .map((c, index) => {
      const house = houses.find((h) => h.id === c.houseId);
      const percentage = ((c.voteCount / totalVotes) * 100).toFixed(1) + '%';
      return {
        Rank: index + 1,
        Name: c.name,
        House: house?.name || 'Unknown',
        Votes: c.voteCount,
        Percentage: percentage,
      };
    });

  // Calculate total votes per house
  const houseTotals = houses.map((house) => {
    const votesForHouse = candidates
      .filter((c) => c.houseId === house.id)
      .reduce((sum, c) => sum + c.voteCount, 0);
    
    return {
      id: house.id,
      name: house.name,
      totalVotes: votesForHouse,
    };
  }).sort((a, b) => b.totalVotes - a.totalVotes);

  // Sheet 2: House Results
  const houseData = houseTotals.map((h, index) => {
    const percentage = ((h.totalVotes / totalVotes) * 100).toFixed(1) + '%';
    return {
      Rank: index + 1,
      House: h.name,
      'Total Votes': h.totalVotes,
      Percentage: percentage,
    };
  });

  const wb = XLSX.utils.book_new();

  const wsCandidates = XLSX.utils.json_to_sheet(candidateData);
  XLSX.utils.book_append_sheet(wb, wsCandidates, 'Candidate Results');

  const wsHouses = XLSX.utils.json_to_sheet(houseData);
  XLSX.utils.book_append_sheet(wb, wsHouses, 'House Results');

  const dateString = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `EVM_Results_${dateString}.xlsx`);
}
