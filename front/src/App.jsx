import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";
import LoginPage from "@/app/login/page.tsx";
import Navbar from "@/components/navbar.tsx";
import Input from "@/components/input.tsx";

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/home" element={<Input />} />
      </Routes>
    </Router>
  );
}

export default App;
