import PDFDocument from 'pdfkit';

export async function buildSimplePdf(
  title: string,
  subtitle: string,
  sections: { heading: string; lines: string[] }[],
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Brand header bar
    doc.rect(0, 0, doc.page.width, 76).fill('#13463F');
    doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('Sanidhyam', 48, 22);
    doc.fillColor('#F6B444').fontSize(10).font('Helvetica').text('The Presence · Thiruvananthapuram Elder Home Care · sanidhyamcare.com', 48, 48);

    doc.moveDown(2.2);
    doc.fillColor('#111827').fontSize(18).font('Helvetica-Bold').text(title, 48, 96);
    doc.fillColor('#4B5563').fontSize(10).font('Helvetica').text(subtitle, 48, 120);
    doc.moveTo(48, 138).lineTo(doc.page.width - 48, 138).strokeColor('#D1D5DB').stroke();

    let y = 154;
    for (const sec of sections) {
      if (y > doc.page.height - 120) {
        doc.addPage();
        y = 54;
      }
      doc.fillColor('#13463F').fontSize(12).font('Helvetica-Bold').text(sec.heading, 48, y);
      y += 18;
      for (const line of sec.lines) {
        if (y > doc.page.height - 60) {
          doc.addPage();
          y = 54;
        }
        doc.fillColor('#1F2937').fontSize(10).font('Helvetica').text(line, 48, y, {
          width: doc.page.width - 96,
        });
        y = doc.y + 4;
      }
      y += 10;
    }

    doc.end();
  });
}
