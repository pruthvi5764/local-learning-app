
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const createPDFDoc = () => {
    // A4 size in mm: 210 x 297
    return new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        compress: true
    });
};

export const addPageToPDF = async (pdf: jsPDF, element: HTMLElement, isFirstPage = false) => {
    if (!isFirstPage) {
        pdf.addPage();
    }

    const canvas = await html2canvas(element, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
        logging: false,
        backgroundColor: '#fdfbf7' // Match note background
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.8);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    // Calculate ratio to fit width
    const ratio = pdfWidth / imgWidth;
    const finalHeight = imgHeight * ratio;

    // If height exceeds A4, we might need multiple pages for one note (advanced)
    // For now, let's assume one note fits or we scale it to fit if it's massive, 
    // or just let it spill (which jspdf won't handle auto-split).
    // Better approach: Split canvas if too tall.

    let heightLeft = finalHeight;
    let position = 0;

    // Simple single page add if it fits
    if (finalHeight <= pdfHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, finalHeight);
    } else {
        // Multi-page split loop
        let currentPageHeight = 0;

        while (heightLeft > 0) {
            position = heightLeft - finalHeight; // verify logic... actually standard html2canvas pdf split logic:

            pdf.addImage(imgData, 'JPEG', 0, currentPageHeight * -297, pdfWidth, finalHeight); // Shift image up

            heightLeft -= 297;
            currentPageHeight++;

            if (heightLeft > 0) {
                pdf.addPage();
            }
        }
    }
};

export const savePDF = (pdf: jsPDF, filename: string) => {
    pdf.save(filename);
};
