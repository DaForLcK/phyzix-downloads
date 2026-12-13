import { GLOSSARY_TERMS, GlossaryTerm } from '../data/glossaryData';
import { CurriculumTopicItem } from '../data/curriculumData';

export function getGlossaryTermsForTopic(topic: CurriculumTopicItem, grade: number): GlossaryTerm[] {
  const gradeTerms = GLOSSARY_TERMS.filter((t) => t.grade === grade);

  if (topic.id === 'c7-structure') return gradeTerms.filter(term => ['g7-matter', 'g7-molecule'].includes(term.id));

  const matched = gradeTerms.filter((term) => {
    // Exact interactive ID match
    if (topic.interactiveTopicId && term.relatedInteractiveId === topic.interactiveTopicId) {
      return true;
    }

    const termLower = term.term.toLowerCase();
    const topicNameLower = topic.name.toLowerCase();
    const summaryLower = topic.summary.toLowerCase();

    // Direct string match
    if (topicNameLower.includes(termLower) || termLower.includes(topicNameLower)) {
      return true;
    }

    // Key stem matches
    const termWords = termLower.split(/[\s,-]+/).filter((w) => w.length > 3);
    const hasWordInTopic = termWords.length > 0 && termWords.every(
      (w) => topicNameLower.includes(w) || summaryLower.includes(w)
    );

    if (hasWordInTopic) return true;

    // Law names match
    const lawMatch = topic.laws.some((law) => {
      const lawNameLower = law.name.toLowerCase();
      return lawNameLower.includes(termLower) || (termWords.length > 0 && termWords.every((w) => lawNameLower.includes(w)));
    });

    return lawMatch;
  });

  return matched;
}
