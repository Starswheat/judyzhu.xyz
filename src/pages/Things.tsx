import { GithubLogo } from '@phosphor-icons/react';
import { BakeryPlate, CognitionPlate, LoopPlate, WishlistPlate } from '../components/ProjectPlates';
import { projectLinks, projects, site } from '../content';

const plates = { bakery: <BakeryPlate />, wishlist: <WishlistPlate />, loop: <LoopPlate />, cognition: <CognitionPlate /> };

export default function Things() {
  return <>
    <h1>{site.intro}</h1>
    <ul className="projects">
      {projects.map(project => <li key={project.id}>
        <a className="project" href={project.href}>{plates[project.id]}<span>{project.title}</span></a>
        {project.source && <a className="icon-link" href={project.source} target="_blank" rel="noreferrer" aria-label={`${project.title} · ${projectLinks.source}`}><GithubLogo size={18} aria-hidden="true" /></a>}
      </li>)}
    </ul>
  </>;
}
