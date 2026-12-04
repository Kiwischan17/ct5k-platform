import {fmt} from '../analytics/engine';
import {type Answer, type Citation} from './analyze';

export const uniqueCitations = (answer: Answer) =>
  [...new Map((answer.evidence.length ? answer.evidence : [{citation: answer.source}]).map(item => {
    const citation = item.citation;
    return [`${citation.id}:${citation.reference ?? ''}`, citation] as const;
  })).values()];

const citationText = (citation: Citation) =>
  [citation.title, citation.publisher, citation.reference].filter(Boolean).join(' · ');

export function reportText(question: string, answer: Answer) {
  return [`**Câu hỏi**\n${question}`, `**Kết quả**\n${answer.text}`,
    answer.ai && `**Diễn giải Gemini**\n${answer.ai}`,
    answer.limits.length > 0 && `**Giới hạn**\n${answer.limits.join('\n')}`]
    .filter(Boolean).join('\n\n');
}

export async function exportWord(title: string, text: string, answer: Answer) {
  const {Document, Packer, Paragraph, HeadingLevel} = await import('docx');
  const markdown = text.replace(/\*\*/g, '');
  const doc = new Document({styles: {default: {document: {run: {font: 'Times New Roman', size: 26}}}}, sections: [{children: [
    new Paragraph({text: title, heading: HeadingLevel.TITLE}),
    ...markdown.split('\n').map(line => new Paragraph(line)),
    new Paragraph({text: 'Số liệu và bằng chứng', heading: HeadingLevel.HEADING_1}),
    ...answer.evidence.map(item => new Paragraph(`${item.label} · ${fmt(item.value)} · ${citationText(item.citation)}`)),
    new Paragraph({text: 'Nguồn tham chiếu', heading: HeadingLevel.HEADING_1}),
    ...uniqueCitations(answer).map(citation => new Paragraph(citationText(citation))),
  ]}]});
  const url = URL.createObjectURL(await Packer.toBlob(doc));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'CT5K-bao-cao-phan-tich.docx';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
