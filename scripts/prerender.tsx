import { readFile, writeFile, readdir } from 'node:fs/promises'
import { renderToString } from 'react-dom/server'
import App from '../src/App'
import { education, profile, resumes, projects, jobs, skills, archive } from '../src/data'

const save = (file: string, text: string) => writeFile('dist/' + file, text)
const projectData = projects.map((p) => ({
  ...p,
  status: p.developing ? 'In development' : 'Implemented',
  url: profile.url + '#project/' + p.id,
}))
const structured = {
  ...profile,
  education,
  experience: jobs,
  projects: projectData,
  skills,
  archive,
  resumes: resumes.map((r) => ({ ...r, url: profile.url + r.file })),
}
await save('resume.json', JSON.stringify(structured, null, 2))
await save(
  'portfolio.md',
  [
    '# ' + profile.name,
    profile.headline,
    [profile.email, profile.location, profile.github, profile.linkedin].join(' · '),
    '## Education',
    education.degree +
      ' at ' +
      education.school +
      '. Expected ' +
      education.graduation +
      '. AI concentration GPA ' +
      education.aiGpa +
      '.',
    education.awards.join(' · '),
    education.olympiad,
    'Coursework includes ' + education.courses.join(', ') + '.',
    'Completed certifications include ' + education.certifications.join(', ') + '.',
    'In progress — ' + education.pursuing.join(', '),
    '## Experience',
    ...jobs.flatMap((j) => [
      '### ' + j.company + ' · ' + j.role,
      j.area + ' · ' + (j.incoming ? 'Incoming ' : '') + j.date + ' · ' + j.place,
      ...j.details,
    ]),
    '## Projects',
    ...projectData.flatMap((p) => [
      '### [' + p.title + '](' + p.url + ')',
      p.status + ' · ' + p.tech.join(', '),
      p.overview,
      p.outcome,
      ...(p.links || []).map((l) => '[' + l.text + '](' + l.url + ')'),
    ]),
    '## Skills',
    ...skills.map((s) => s.group + ' · ' + s.items.join(', ')),
    '## Résumés',
    ...structured.resumes.map((r) => '[' + r.label + '](' + r.url + ')'),
  ].join('\n\n') + '\n',
)
await save(
  'llms.txt',
  [
    '# ' + profile.name,
    '',
    '> Portfolio of a computing science student in Vancouver, BC. The experiments use synthetic data. Development targets and incoming roles are explicitly labelled.',
    '',
    '## Profile',
    '',
    '- [Text profile](' + profile.url + 'portfolio.md)',
    '- [Structured profile](' + profile.url + 'resume.json)',
    ...structured.resumes.map((r) => '- [' + r.label + '](' + r.url + ')'),
    '',
    '## Case studies',
    '',
    ...projectData.map((p) => '- [' + p.title + '](' + p.url + ') · ' + p.status),
    '',
  ].join('\n'),
)
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: profile.name,
    url: profile.url,
    email: profile.email,
    sameAs: [profile.github, profile.linkedin],
    affiliation: { '@type': 'CollegeOrUniversity', name: education.school },
    knowsAbout: skills.flatMap((g) => g.items),
    award: education.awards,
    subjectOf: projectData.map((p) => ({
      '@type': 'CreativeWork',
      name: p.title,
      description: p.overview,
      url: p.url,
    })),
  },
}
const raw = await readFile('dist/index.html', 'utf8')
const base = raw.match(/href="([^"]*)asc.svg"/)?.[1] ?? '/Portfolio/'
const fonts = (await readdir('dist/assets'))
  .filter((n) => n.endsWith('.woff2'))
  .map(
    (file) =>
      '<link rel="preload" href="' +
      base +
      'assets/' +
      file +
      '" as="font" type="font/woff2" crossorigin>',
  )
  .join('')
const html = raw
  .replace(
    '</head>',
    () =>
      fonts +
      '<script type="application/ld+json">' +
      JSON.stringify(jsonLd).replaceAll('<', '\\u003c') +
      '</script></head>',
  )
  .replace(
    '<div id="root"></div>',
    () =>
      '<div id="root">' +
      renderToString(<App />) +
      '</div><noscript><a href="./portfolio.md">Read all projects in plain text</a></noscript>',
  )
await save('index.html', html)
for (const [old, id] of [
  ['projects', 'projects'],
  ['contacts', 'contact'],
])
  await save(
    old + '.html',
    '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>' +
      profile.name +
      '</title><meta http-equiv="refresh" content="0;url=./#' +
      id +
      '"><a href="./#' +
      id +
      '">' +
      id +
      '</a></html>',
  )
await save('.nojekyll', '')
