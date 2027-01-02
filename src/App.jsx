import {Outlet, Route, Routes} from 'react-router-dom';

import Background from './components/Background/Background.jsx';
import Navbar from './components/Navbar/Navbar.jsx';
import Footer from './components/Footer/Footer.jsx';

import Home from './pages/Home/Home.jsx';
import RandomWheel from './pages/RandomWheel/RandomWheel.jsx';
import NotFound from './pages/NotFound/NotFound.jsx';
import './App.css';
import Grid25 from "./pages/Grid25/Grid25.jsx";
import TypingGame from "./pages/TypingGame/TypingGame";
import BlueMatrix from './pages/BlueMatrix/BlueMatrix.jsx';
import LightClock from './pages/LightClock/LightClock.jsx';

function Layout() {
    return (
        <div className="app">
            <Background/>
            <Navbar/>
            <div className="page">
                <Outlet/>
            </div>
            <Footer/>
        </div>
    );
}

export default function App() {
    return (
        <Routes>
            <Route path="/blue-matrix" element={<BlueMatrix/>}/>
            <Route path="/light-clock" element={<LightClock/>}/>
            <Route path="/bg" element={<Background/>}/>

            <Route element={<Layout/>}>
                <Route path="/" element={<Home/>}/>
                <Route path="/wheel" element={<RandomWheel/>}/>
                <Route path="/grid25" element={<Grid25/>}/>
                <Route path="/typing" element={<TypingGame/>}/>
                <Route path="*" element={<NotFound/>}/>
            </Route>
        </Routes>
    );
}
