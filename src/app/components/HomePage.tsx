import Image from 'next/image'
import Link from 'next/link'
import { FiArrowUpRight, FiClipboard, FiUsers } from 'react-icons/fi'
import { LuRadio } from 'react-icons/lu'
import HomeActions from './HomeActions'
import SampleProps from './SampleProps'
import s from './HomePage.module.css'

export default function HomePage() {
  return (
    <div className={s.home}>
      <div className="wrap">
        <section className={s.hero}>
          <div className={s.intro}>
            <h1>
              Super Bowl <span>Prop Sheet</span>
            </h1>
            <p>
              Make your picks from the opening coin toss to the color of the Gatorade shower.
              Invite friends with a unique group link and watch scores update live.
            </p>
            <HomeActions />
          </div>
          <Image
            className={s.shower}
            src="/images/football-and-cooler.webp"
            alt="A football spirals past an orange cooler as blue Gatorade splashes to the side."
            width={600}
            height={500}
            sizes="(max-width: 420px) 88vw, (max-width: 760px) 370px, (max-width: 1168px) 48vw, 548px"
            preload
          />
        </section>
        <section className={s.prize}>
          <Image src="/images/trophy.svg" alt="" width={108} height={96} />
          <h2>$50 grand prize</h2>
          <p>The highest-scoring sheet across all groups wins $50.</p>
          <Link href="/global-leaderboard">
            View leaderboard <FiArrowUpRight />
          </Link>
        </section>
        <section className={s.guide} id="how-to-play">
          <div>
            <h2>How to play</h2>
            <ol>
              <li>
                <FiUsers />
                <div>
                  <h3>Invite your friends</h3>
                  <p>
                    Create a group, then tap Invite to get your link. Send it to friends or share it
                    at your Super Bowl party.
                  </p>
                </div>
              </li>
              <li>
                <FiClipboard />
                <div>
                  <h3>Lock in your picks</h3>
                  <p>
                    Choose an answer for each prop. Review your sheet and submit it before kickoff.
                  </p>
                </div>
              </li>
              <li>
                <LuRadio />
                <div>
                  <h3>Follow the scores live</h3>
                  <p>
                    See who’s ahead in your group and on the global leaderboard as each answer comes
                    in.
                  </p>
                </div>
              </li>
            </ol>
          </div>
          <SampleProps />
        </section>
      </div>
    </div>
  )
}
