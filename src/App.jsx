import { MotionConfig } from 'framer-motion';
import AboutMeMain from './components/aboutMeSection/AboutMeMain';
import ContactMeMain from './components/contactMeSection/ContactMeMain';
import ExperienceMain from './components/experienceSection/ExperienceMain';
import FooterMain from './components/footer/FooterMain';
import HeroMain from './components/heroSection/HeroMain';
import NavbarMain from './components/navbar/NavbarMain';
import ProjectsMain from './components/projectsSection/ProjectsMain';
import SkillsMain from './components/skillsSection/SkillsMain';
import Journey from './journey/Journey';

function App() {
  return(
    <MotionConfig reducedMotion="user">
    <div className="font-body">
        <Journey />
        <NavbarMain />
        {/* The order of these sections is the order of the 3D stops in journey/path.js */}
        <main className="relative z-10">
          <HeroMain />
          <AboutMeMain />
          <SkillsMain />
          <ExperienceMain />
          <ProjectsMain />
          <ContactMeMain />
        </main>
        <FooterMain />
    </div>
    </MotionConfig>
  );
}

export default App
