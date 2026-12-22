import type { Content, ContentStack, TDocumentDefinitions } from 'pdfmake/interfaces';
import { dictionaries } from '@/lib/i18n/dictionaries';
import type {
  CertificationItem, EducationItem, ExperienceItem, Locale, LocalizedText,
  Profile, Project, SkillGroup,
} from '@/types/domain';

export interface ResumeData {
  profile: Profile;
  skillGroups: SkillGroup[];
  experiences: ExperienceItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  projects: Project[];
}

export function localizeResume(value: LocalizedText | null | undefined, locale: Locale) {
  return value?.[locale]?.trim() || value?.en?.trim() || value?.vi?.trim() || '';
}

function section(title: string, items: Content[], id?: string): Content[] {
  const [first, ...rest] = items;
  if (!first) return [];
  const heading: ContentStack & { id?: string } = {
    id,
    stack: [
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 511, y2: 0, lineWidth: 0.6, lineColor: '#d9dce0' }], margin: [0, 13, 0, 11] },
      { text: title.toLocaleUpperCase(), style: 'sectionTitle' },
      first,
    ],
    unbreakable: true,
  };
  return [heading, ...rest];
}

export function buildResumeDocument(data: ResumeData, locale: Locale): TDocumentDefinitions {
  const t = dictionaries[locale];
  const localize = (value: LocalizedText | null | undefined) => localizeResume(value, locale);
  const { profile, skillGroups, experiences, education, certifications, projects } = data;
  const contact = [localize(profile.location), profile.email,
    profile.websiteDomain !== 'localhost' ? profile.websiteDomain : ''].filter(Boolean);

  const skills = skillGroups.filter(group => group.skills.some(skill => skill.visible));
  const skillRows: Content[] = [];
  for (let index = 0; index < skills.length; index += 2) {
    const columns: Content[] = skills.slice(index, index + 2).map(group => ({
      stack: [
        { text: localize(group.name).toLocaleUpperCase(), style: 'skillTitle' },
        { text: group.skills.filter(skill => skill.visible).map(skill => skill.name).join(', ') },
      ],
    }));
    if (columns.length === 1) columns.push({ text: '' });
    skillRows.push({ columns, columnGap: 16, margin: [0, 0, 0, 8], unbreakable: true });
  }

  const experienceItems: Content[] = experiences.map(exp => ({
    stack: [
      { columns: [{ text: localize(exp.role), style: 'itemTitle' }, { text: exp.period, style: 'meta', width: 'auto' }] },
      { text: exp.organization, style: 'secondary' },
      { text: localize(exp.summary), margin: [0, 3, 0, 0] },
    ],
    margin: [0, 0, 0, 9],
    unbreakable: true,
  }));
  const projectItems: Content[] = projects.map(project => ({
    id: 'project-' + project.id,
    stack: [
      { text: localize(project.title), style: 'itemTitle' },
      { text: project.techStack.join(' · '), style: 'meta' },
      { text: localize(project.summary), margin: [0, 3, 0, 0] },
    ],
    margin: [0, 0, 0, 9],
    unbreakable: true,
  }));
  const educationItems: Content[] = education.map(edu => ({
    stack: [
      { text: edu.institution, style: 'itemTitle' },
      { text: [localize(edu.degree), edu.period].filter(Boolean).join(' · '), style: 'secondary' },
    ],
    margin: [0, 0, 0, 7],
    unbreakable: true,
  }));
  const certificationItems: Content[] = certifications.map(cert => ({
    stack: [
      { text: cert.name, style: 'itemTitle' },
      { text: [cert.issuer, cert.issueDate].filter(Boolean).join(' · '), style: 'secondary' },
    ],
    margin: [0, 0, 0, 7],
    unbreakable: true,
  }));

  return {
    pageSize: 'A4',
    pageMargins: [42, 38, 42, 38],
    info: { title: profile.fullName + ' - CV', author: profile.fullName },
    pageBreakBefore: (node, pages) => node.id === 'projects-section' &&
      pages.getPreviousNodesOnPage().length > 0 &&
      pages.getNodesOnNextPage().some(next => next.id?.startsWith('project-')),
    defaultStyle: { font: 'Roboto', fontSize: 10, color: '#404040', lineHeight: 1.22 },
    styles: {
      name: { fontSize: 24, bold: true, color: '#101010', lineHeight: 1.08 },
      title: { fontSize: 12, color: '#404040', margin: [0, 4, 0, 6] },
      meta: { fontSize: 9, color: '#666666' },
      secondary: { fontSize: 10, color: '#555555' },
      sectionTitle: { fontSize: 9, color: '#666666', characterSpacing: 1.2, margin: [0, 0, 0, 10] },
      skillTitle: { fontSize: 9, bold: true, color: '#171717', margin: [0, 0, 0, 3] },
      itemTitle: { fontSize: 11, bold: true, color: '#171717' },
    },
    content: [
      { text: profile.fullName, style: 'name' },
      { text: localize(profile.title), style: 'title' },
      { text: contact.join('     '), style: 'meta' },
      { text: localize(profile.shortBio), margin: [0, 10, 0, 0] },
      ...section(t.about.skillsTitle, skillRows),
      ...section(t.nav.experience, experienceItems),
      ...section(t.nav.projects, projectItems, 'projects-section'),
      ...section(t.about.educationTitle, educationItems),
      ...section(t.about.certificationsTitle, certificationItems),
    ],
  };
}

export async function downloadResumePdf(data: ResumeData, locale: Locale) {
  const [{ default: pdfMake }, { default: pdfFonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  pdfMake.addVirtualFileSystem(pdfFonts);
  await pdfMake.createPdf(buildResumeDocument(data, locale)).download(
    'Tran-Ngoc-Minh-CV-' + locale.toUpperCase() + '.pdf',
  );
}
