// @vitest-environment jsdom

import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { PatentsSection } from '../components/AcademicSections';
import profileData from '../public/profile.json';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    json: async () => profileData,
  })));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function renderLoadedApp() {
  render(<App />);
  await waitFor(() => expect(screen.getByRole('heading', { name: '科研项目' })).toBeTruthy());
}

describe('academic list sections', () => {
  it('keeps the protected navigation, hero, and biography content visible', async () => {
    await renderLoadedApp();

    expect(screen.getByRole('button', { name: '首页' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '简介 & 经历' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: profileData.profile.name })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '简介 & 教育背景' })).toBeTruthy();
    expect(screen.getByText(profileData.profile.bio)).toBeTruthy();
    const openReview = screen.getByRole('link', { name: 'OpenReview' });
    expect(openReview.getAttribute('href')).toBe(profileData.profile.openReviewUrl);
    expect(openReview.getAttribute('target')).toBe('_blank');
  });

  it('renders every research project as one compact numbered list item', async () => {
    await renderLoadedApp();
    const section = screen.getByRole('heading', { name: '科研项目' }).closest('section');
    const list = section?.querySelector('ol');

    expect(list).toBeTruthy();
    expect(list?.querySelectorAll(':scope > li')).toHaveLength(profileData.projects.length);
    expect(within(list as HTMLOListElement).getByText(profileData.projects[0].title)).toBeTruthy();
    expect(within(list as HTMLOListElement).getByText(/国家自然科学基金委员会.*主持.*2025\.01/)).toBeTruthy();
  });

  it('links published papers and distinguishes accepted papers with and without public URLs', async () => {
    await renderLoadedApp();
    const section = screen.getByRole('heading', { name: '科研论文' }).closest('section');
    const citations = section?.querySelectorAll('ol > li');

    expect(citations).toHaveLength(profileData.publications.length);
    expect(citations?.[0].textContent).toContain(profileData.publications[0].title);
    expect(citations?.[1].textContent).toContain(profileData.publications[1].title);
    expect(citations?.[14].textContent).toContain(profileData.publications[14].title);
    expect(citations?.[0].querySelector('em')).toBeTruthy();
    const papers = [...profileData.publications].sort((a, b) => Number(b.year) - Number(a.year));
    citations?.forEach((citation, index) => {
      const paper = papers[index];
      const title = within(citation as HTMLElement).getByText(paper.title);
      const href = paper.pageUrl || paper.pdfUrl;
      if (href) {
        expect(title.getAttribute('href')).toBe(href);
      } else {
        expect(paper.status).toBe('accepted');
        expect(title.closest('a')).toBeNull();
      }
      expect(citation.textContent?.includes('[Accepted]')).toBe(paper.status === 'accepted');
      expect(citation.querySelector('strong')?.textContent?.endsWith('*')).toBe(!!paper.isCorresponding);
    });
    expect(section?.textContent).not.toContain('[论文页面]');

    const kepo = within(section as HTMLElement).getByRole('link', { name: /^KEPo:/ }).closest('li');
    const kepoLinks = within(kepo as HTMLElement).getAllByRole('link');
    expect(kepoLinks).toHaveLength(2);
    expect(kepoLinks[0].getAttribute('href')).toBe('https://doi.org/10.1145/3774904.3792547');
    expect(kepoLinks[1].textContent).toBe('[PDF]');
    expect(kepoLinks.every(link => link.getAttribute('target') === '_blank')).toBe(true);
    expect(kepo?.textContent).not.toContain('[Accepted]');
  });

  it('separates event dates from publication dates and keeps DBLP venue details intact', async () => {
    await renderLoadedApp();
    const section = document.getElementById('publications')!;
    const row = (title: RegExp) => within(section).getByText(title).closest('li')!;
    const kepo = row(/^KEPo:/);
    expect(kepo.textContent).toContain('WWW 2026: 2308-2319');
    expect(kepo.textContent).toContain('Virtual Event [Dubai, United Arab Emirates], June 29 – July 3, 2026');
    expect(kepo.querySelector('time')?.dateTime).toBe('2026-04-12');
    expect(row(/^Why Supervised/).querySelector('time')?.textContent).toBe('July 2026');
    expect(row(/^From Tradeoff/).textContent).toContain('ACM Trans. Inf. Syst. 44(5): 122:1-122:28 (2026)');
    expect(row(/^GKA-GPT/).textContent).toContain('Knowl. Based Syst. 309: 112763 (2025)');
    expect(row(/^Towards Pattern-aware/).textContent).toContain('VLDB 2025, London, United Kingdom');
    expect(row(/^NeuroPath:/).querySelector('time')?.dateTime).toBe('2026-04-23');
  });

  it('shows only verified dates without placeholders, empty rows or stray separators', async () => {
    await renderLoadedApp();
    const rows = document.querySelectorAll('#publications ol > li');
    rows.forEach((row, i) => {
      const paper = profileData.publications[i];
      if (paper.conference) {
        expect(row.textContent).toContain(paper.conference.location);
        expect(row.textContent).toContain(paper.conference.dates);
      }
      const date = paper.onlineDate || paper.publicationDate;
      expect(row.textContent).not.toMatch(/待核实|待定|待分配/);
      expect(row.querySelectorAll('p')).toHaveLength(paper.conference || date ? 2 : 1);
      expect(row.textContent?.includes('·')).toBe(Boolean(paper.conference && date));
      if (date) {
        expect(row.querySelector('time')?.dateTime).toBe(date);
      } else {
        expect(row.querySelector('time')).toBeNull();
      }
      expect(row.textContent?.includes('[Early Access]')).toBe(paper.status === 'early-access');
    });
  });

  it('distinguishes corresponding authors from affiliation and equal contribution marks', async () => {
    await renderLoadedApp();
    const row = (title: RegExp) => screen.getByRole('link', { name: title }).closest('li')!;
    const poison = row(/^When Poison Meets Structure/);
    expect(poison.textContent).toContain('and Ke Qin*');
    expect(poison.querySelector('strong')?.textContent).toBe('Shuang Liang');
    expect(row(/^RobustPT:/).textContent).not.toContain('*');
    expect(row(/^Beta-LR:/).textContent).toContain('Ke Qin*, and Shuang Liang*');
  });

  it('lists only granted inventions, newest first, separately from software copyrights', async () => {
    await renderLoadedApp();
    const section = screen.getByRole('heading', { name: '专利软著' }).closest('section');

    const patents = profileData.patents.filter(patent => patent.type === '发明专利');
    expect(within(section as HTMLElement).getByRole('heading', { name: `已授权发明专利（${patents.length} 项）` })).toBeTruthy();
    expect(within(section as HTMLElement).getByRole('heading', { name: '软件著作权' })).toBeTruthy();
    const rows = section?.querySelectorAll('[data-kind="patent"]');
    expect(rows).toHaveLength(patents.length);
    expect(new Set(patents.map(patent => patent.number)).size).toBe(patents.length);
    patents.sort((a, b) => b.date.localeCompare(a.date)).forEach((patent, index) => {
      expect(patent.number).toMatch(/^ZL\d{12}\.[0-9X]$/);
      expect(rows?.[index].textContent).toContain(patent.title);
      expect(rows?.[index].textContent).toContain(`专利号 ${patent.number}, 授权日期 ${patent.date}`);
    });
    expect(section?.querySelectorAll('[data-kind="software"]')).toHaveLength(2);
    expect(section?.textContent).toContain('专利号 ZL202110305818.4');
    expect(section?.textContent).toContain('专利号 ZL202210065665.5, 授权日期 2026-01-06');
    expect(section?.textContent).not.toContain('申请号');
    expect(section?.textContent).toContain('登记号 2022SR0317451');
  });

  it('hides application records even when they have a filing date', () => {
    const grant = profileData.patents[0];
    const application = { ...grant, title: '仅申请', number: 'CN202500000001.0' };
    render(<PatentsSection patents={[application, grant]} />);
    expect(screen.queryByText(application.title)).toBeNull();
    expect(screen.getByRole('heading', { name: '已授权发明专利（1 项）' })).toBeTruthy();
  });
});
