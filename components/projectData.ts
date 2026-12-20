export interface ProjectDefinition {
  number: string;
  name: string;
  description: string;
  tech: string;
  imageUrl?: string;
  imageFocus?: 'center' | 'left';
  coverKind?: 'image' | 'collaborative-terminal';
  coverMotion?: 'parallax';
  link: string;
  githubRepo?: string;
  starBadgeUrl?: string;
}

export const getStarBadgeUrl = (repository: string): string =>
  `https://img.shields.io/github/stars/${repository}?style=flat-square&logo=github&logoColor=white&label=STARS&labelColor=111111&color=ff2d20`;

export const withStars = (
  project: Omit<ProjectDefinition, 'starBadgeUrl'> & { githubRepo: string },
): ProjectDefinition => ({
  ...project,
  starBadgeUrl: getStarBadgeUrl(project.githubRepo),
});

// The GitHub star badge needs a public repository: wrap the project in withStars({ ..., githubRepo: 'owner/name' }).
export const PROJECT_DATA: ProjectDefinition[] = [
  { number: '01', name: 'Project One', description: 'What it is, in one line', tech: 'Tool • Tool • Tool', imageUrl: '/projects/one.svg', link: 'https://example.com' },
  { number: '02', name: 'Project Two', description: 'What it is, in one line', tech: 'Tool • Tool • Tool', imageUrl: '/projects/two.svg', link: 'https://example.com' },
  { number: '03', name: 'Project Three', description: 'This cover is drawn in code', tech: 'Tool • Tool • Tool', coverKind: 'collaborative-terminal', coverMotion: 'parallax', link: 'https://example.com' },
  { number: '04', name: 'Project Four', description: 'What it is, in one line', tech: 'Tool • Tool • Tool', imageUrl: '/projects/four.svg', link: 'https://example.com' },
];
