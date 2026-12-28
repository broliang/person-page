import React from 'react';
import { Patent, Project, Publication } from '../types';

const isKnownValue = (value?: string) => Boolean(value && value.trim() && value.trim() !== '-');

const externalLinkProps = {
  target: '_blank',
  rel: 'noreferrer noopener',
};

interface AcademicSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

const AcademicSection: React.FC<AcademicSectionProps> = ({ id, title, children }) => (
  <section id={id} className="scroll-mt-20 bg-white py-14">
    <div className="container mx-auto max-w-5xl px-6">
      <h2 className="mb-8 border-b border-slate-200 pb-3 text-left text-lg font-semibold text-slate-900">
        {title}
      </h2>
      {children}
    </div>
  </section>
);

export const ProjectsSection: React.FC<{ projects: Project[] }> = ({ projects }) => (
  <AcademicSection id="projects" title="科研项目">
    <ol className="list-decimal space-y-0 pl-6 text-[15px] leading-[1.6] text-slate-700 marker:text-slate-400">
      {projects.map((project, index) => {
        const summary = [project.source, project.role, project.period].filter(isKnownValue);
        const details = [
          isKnownValue(project.code) ? `项目编号：${project.code}` : '',
          isKnownValue(project.funding) ? `经费：${project.funding}` : '',
        ].filter(Boolean);

        return (
          <li key={`${project.title}-${index}`} className="break-words border-b border-slate-100 py-4 pl-2 first:pt-0 last:border-b-0 last:pb-0">
            <div className="font-semibold text-slate-900">{project.title}</div>
            {summary.length > 0 && <div className="mt-1 text-[14px] text-slate-600">{summary.join(' · ')}</div>}
            {details.length > 0 && <div className="mt-0.5 text-[14px] text-slate-400">{details.join(' · ')}</div>}
          </li>
        );
      })}
    </ol>
  </AcademicSection>
);

const sortPublicationsByYear = (publications: Publication[]) => publications
  .map((publication, index) => ({ publication, index }))
  .sort((a, b) => {
    const yearDifference = (Number.parseInt(b.publication.year, 10) || 0) - (Number.parseInt(a.publication.year, 10) || 0);
    return yearDifference || a.index - b.index;
  })
  .map(({ publication }) => publication);

const formatPublicationDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: date.length === 10 ? 'numeric' : undefined,
    timeZone: 'UTC',
  });

const PublicationDetails: React.FC<{ publication: Publication }> = ({ publication }) => {
  const { conference, onlineDate, publicationDate, status } = publication;
  const date = onlineDate || publicationDate;

  return (
    <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
      {conference && (
        <>
          {conference.name && <>{conference.name}, </>}
          {conference.location}, {conference.dates}
          <span className="mx-2" aria-hidden="true">·</span>
        </>
      )}
      {date ? (
        <>
          {onlineDate ? '在线发表' : '发表'}{' '}
          <time dateTime={date}>{formatPublicationDate(date)}</time>
        </>
      ) : (
        status === 'accepted' ? '发表日期待定' : '发表日期待核实'
      )}
      {status === 'early-access' && <span className="ml-2">卷期待定</span>}
    </p>
  );
};

const HighlightedAuthors: React.FC<{ authors: string }> = ({ authors }) => (
  <>
    {authors.split(/(Shuang Liang\*?|梁爽\*?)/g).map((part, index) => (
      /^(Shuang Liang|梁爽)/.test(part)
        ? <strong key={`${part}-${index}`} className="font-semibold text-slate-900">{part}</strong>
        : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>
    ))}
  </>
);

const PublicationTitle: React.FC<{ publication: Publication }> = ({ publication }) => {
  const href = publication.pageUrl || publication.pdfUrl;
  const className = href
    ? 'font-medium text-blue-700 underline-offset-2 hover:underline'
    : 'font-medium text-slate-900';

  return href ? (
    <a href={href} className={className} {...externalLinkProps}>{publication.title}</a>
  ) : (
    <span className={className}>{publication.title}</span>
  );
};

export const PublicationsSection: React.FC<{ publications: Publication[] }> = ({ publications }) => {
  const sortedPublications = sortPublicationsByYear(publications);

  return (
    <AcademicSection id="publications" title="科研论文">
      <p className="mb-5 text-[14px] leading-[1.6] text-slate-500">* 表示通讯作者。期刊按卷号（期号）列示，会议地点与会期另列。</p>
      <ol className="list-decimal space-y-0 pl-6 text-[15px] leading-[1.6] text-slate-700 marker:text-slate-400">
        {sortedPublications.map((publication, index) => {
          const showYear = publication.year && !publication.venue.includes(publication.year);

          return (
            <li key={`${publication.title}-${index}`} className="break-words border-b border-slate-100 py-3.5 pl-2 first:pt-0 last:border-b-0 last:pb-0">
              <p>
                <HighlightedAuthors authors={publication.authors} />:
                {' '}<PublicationTitle publication={publication} />.{' '}
                <em className="not-italic font-medium text-slate-800">{publication.venue}</em>
                {showYear && <> ({publication.year})</>}
                {publication.status === 'early-access' && <span className="ml-2 whitespace-nowrap text-[13px] text-slate-500">[Early Access]</span>}
                {publication.status === 'accepted' && <span className="ml-2 whitespace-nowrap text-[13px] text-slate-500">[Accepted]</span>}
                {publication.tags?.map(tag => (
                  <span key={tag} className="ml-2 whitespace-nowrap text-[13px] text-slate-500">[{tag}]</span>
                ))}
                {publication.pdfUrl && (
                  <a href={publication.pdfUrl} className="ml-2 whitespace-nowrap text-[14px] text-blue-700 hover:underline" {...externalLinkProps}>[PDF]</a>
                )}
              </p>
              <PublicationDetails publication={publication} />
            </li>
          );
        })}
      </ol>
    </AcademicSection>
  );
};

const formatPeople = (people: string) => people
  .split(/[;；]/)
  .map(person => person.trim())
  .filter(Boolean)
  .join('，');

const PatentList: React.FC<{ patents: Patent[]; kind: 'patent' | 'software' }> = ({ patents, kind }) => (
  <ol className="list-decimal space-y-0 pl-6 text-[15px] leading-[1.6] text-slate-700 marker:text-slate-400">
    {patents.map((patent, index) => {
      const isSoftware = kind === 'software';
      const numberLabel = isSoftware ? '登记号' : '专利号';
      const dateLabel = isSoftware ? '日期' : '授权日期';

      return (
        <li
          key={`${patent.number}-${index}`}
          data-kind={kind}
          className="break-words border-b border-slate-100 py-3.5 pl-2 first:pt-0 last:border-b-0 last:pb-0"
        >
          <p>
            {formatPeople(patent.inventors)}.{' '}
            <strong className="font-semibold text-slate-900">{patent.title}</strong>.
            {isKnownValue(patent.number) && <> {numberLabel} {patent.number}</>}
            {isKnownValue(patent.date) && <>, {dateLabel} {patent.date}</>}
            {isKnownValue(patent.status) && <>, {patent.status}</>}.
            {patent.link && (
              <a href={patent.link} className="ml-2 whitespace-nowrap text-[14px] text-blue-700 hover:underline" {...externalLinkProps}>[证明文件]</a>
            )}
          </p>
        </li>
      );
    })}
  </ol>
);

export const PatentsSection: React.FC<{ patents: Patent[] }> = ({ patents }) => {
  const grantedPatents = patents
    .filter(patent => patent.type === '发明专利' && patent.number.startsWith('ZL') && isKnownValue(patent.date))
    .sort((a, b) => b.date.localeCompare(a.date));
  const softwareCopyrights = patents.filter(patent => patent.type.includes('软件') || patent.type.includes('软著'));

  return (
    <AcademicSection id="patents" title="专利软著">
      <div className="space-y-8">
        <div>
          <h3 className="mb-4 text-base font-semibold text-slate-900">已授权发明专利（{grantedPatents.length} 项）</h3>
          <PatentList patents={grantedPatents} kind="patent" />
        </div>
        <div>
          <h3 className="mb-4 text-base font-semibold text-slate-900">软件著作权</h3>
          <PatentList patents={softwareCopyrights} kind="software" />
        </div>
      </div>
    </AcademicSection>
  );
};
