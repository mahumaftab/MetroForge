import HelpModal from "./components/HelpModal";
import HowToCard from "./components/HowToCard";
import ThemeToggle from "./components/ThemeToggle";
import ControlsList from "./components/ControlsList";
import Credits from "./components/Credits";
import "./App.css";

function App() {
  return (
    <main className="metroforge-test">
      <header className="app-header">
        <div>
          <h1>MetroForge</h1>
          <p>City-Scale Digital Twin Platform</p>
        </div>

        <div className="app-buttons">
          <HelpModal />
          <ThemeToggle />
        </div>
      </header>

      <HowToCard />

      <ControlsList />

      <Credits />
    </main>
  );
}

export default App;
