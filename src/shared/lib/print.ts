import { logger } from './logger';

/**
 * Print an HTML fragment on its own. The #print-sheet element is the only thing
 * visible under @media print (see globals.css). Callers must escape their data.
 */
export function printHtml(html: string): void {
  try {
    let sheet = document.getElementById('print-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'print-sheet';
      document.body.appendChild(sheet);
    }
    sheet.innerHTML = html;
    window.print();
  } catch (error) {
    logger.error('print', error);
  }
}
