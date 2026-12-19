import projects from '../../data/projects.json';
import ProjectCard from './ProjectCard';
import ProjectFilter from './ProjectFilter';

const CATEGORIES = ['Professional', 'University', 'Personal'];

/* Projects from template-b-v15.html. A server component: the cards render here as plain HTML.
   Filtering (fused tabs) is the client part. The project panel (ProjectModal) is mounted by page.tsx,
   outside the sections: a section's scroll-exit transform would make it the containing block of
   the panel's position:fixed. */
export default function Projects() {
  const tabs = [
    { key: 'all', label: 'All', count: projects.length },
    ...CATEGORIES.map((c) => ({ key: c.toLowerCase(), label: c, count: projects.filter((p) => p.category === c).length })),
  ];
  return (
    <ProjectFilter tabs={tabs}>
      {projects.map((p, i) => (
        <ProjectCard key={p.id} project={p} index={i} />
      ))}
    </ProjectFilter>
  );
}
