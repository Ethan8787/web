    import avatarImg from '../../assets/avatar/512.png';
    import discordIcon from '../../assets/icons/discord.svg';
    import youtubeIcon from '../../assets/icons/youtube.svg';
    import instagramIcon from '../../assets/icons/instagram.svg';
    import githubIcon from '../../assets/icons/github.svg';
    import './Home.css';
    import {useRef} from "react";
    import ParticleField from './ParticleField';

    const LINKS = [
        {name: 'GitHub', handle: '@Ethan8787', url: 'https://github.com/Ethan8787/', icon: githubIcon},
        {name: 'Discord', handle: '@ethantw.dev', url: 'https://discord.com/users/840394442275815455', icon: discordIcon},
        {name: 'YouTube', handle: '@EthanTwT', url: 'https://www.youtube.com/channel/UCDiFgkr0I6uAgRlBBPnflNw', icon: youtubeIcon},
        {name: 'Instagram', handle: '@ethantw.dev', url: 'https://www.instagram.com/ethantw.dev/', icon: instagramIcon},
    ];

    const LEAD = [["I'm "], ['Ethan'], [', a Computer Science student at '], ['New Taipei Vocational High School ('], ['NTVS', 'accent'], [').']];
    const SUB = [['Learning Jetpack Compose and Flutter.']];

    function LitLine({className, parts, start = 0}) {
        let i = start;
        return (
            <p className={className} aria-label={parts.map(([text]) => text).join('')}>
                {parts.map(([text, mark], n) => (
                    <span key={n} aria-hidden="true"
                          className={mark === 'accent' ? 'lit-accent' : mark ? 'lit-strong' : undefined}>
                    {[...text].map((ch, k) => (
                        <span key={k} className="lit-char" style={{'--n': i++}}>{ch}</span>
                    ))}
                </span>
                ))}
            </p>
        );
    }

    export default function Home() {
        const nameRef = useRef(null);
        const avatarRef = useRef(null);
        return (
            <main className="home">
                <ParticleField targetRef={nameRef} avatarRef={avatarRef}/>
                <div className="home-inner">
                    <header className="home-intro">
                        <div className="home-title">
                            <img ref={avatarRef} className="home-avatar" src={avatarImg} alt="Ethan profile avatar"/>
                            <h1 ref={nameRef} className="home-name">Ethan</h1>
                        </div>

                        <LitLine className="home-lead" parts={LEAD}/>
                        <LitLine className="home-sub" parts={SUB} start={34}/>
                    </header>

                    <nav aria-label="Social links">
                        <ul className="home-links">
                            {LINKS.map(({name, handle, url, icon}, i) => (
                                <li key={name} className="home-item" style={{'--i': i}}>
                                    <a className="home-link" href={url} target="_blank" rel="noreferrer">
                                        <span className="home-link-index">0{i + 1}</span>
                                        <span className="home-link-body">
                                            <span className="home-link-name">{name}</span>
                                            <span className="home-link-handle">{handle}</span>
                                        </span>
                                        <img className="home-link-icon" src={icon} alt=""/>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </main>
        );
    }