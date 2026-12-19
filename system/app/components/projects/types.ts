import projects from '../../data/projects.json';

export type Project = (typeof projects)[number];
export const isUrl = (s: string | undefined) => /^https?:\/\//.test(s ?? '');
