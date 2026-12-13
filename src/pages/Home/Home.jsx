    import avatarImg from '../../assets/avatar/512.png';
    import discordIcon from '../../assets/icons/discord.svg';
    import youtubeIcon from '../../assets/icons/youtube.svg';
    import instagramIcon from '../../assets/icons/instagram.svg';
    import githubIcon from '../../assets/icons/github.svg';
    import './Home.css';

    const LINKS = [
        {name: 'GitHub', handle: '@Ethan8787', url: 'https://github.com/Ethan8787/', icon: githubIcon},
        {name: 'Discord', handle: '@ethantw.dev', url: 'https://discord.com/users/840394442275815455', icon: discordIcon},
        {name: 'YouTube', handle: '@EthanTwT', url: 'https://www.youtube.com/channel/UCDiFgkr0I6uAgRlBBPnflNw', icon: youtubeIcon},
        {name: 'Instagram', handle: '@ethantw.dev', url: 'https://www.instagram.com/ethantw.dev/', icon: instagramIcon},
    ];

    export default function Home() {
        return (
            <main className="home">
                <div className="home-inner">
                    <header className="home-intro">
                        <div className="home-title">
                            <img className="home-avatar" src={avatarImg} alt="Ethan profile avatar"/>
                            <h1 className="home-name">
                                Ethan<span className="home-cursor" aria-hidden="true">_</span>
                            </h1>
                        </div>

                        <p className="home-desc">
                            I'm <strong>Ethan</strong>, a Computer Science student at New Taipei Vocational High School (<strong>NTVS</strong>).
                            Learning Jetpack Compose and Flutter.
                        </p>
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