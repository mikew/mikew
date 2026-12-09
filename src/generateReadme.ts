import { mkdir, writeFile } from 'node:fs/promises'

import {
  api,
  pin,
  topLangs,
} from '@stats-organization/github-readme-stats-core'

const THEME = 'nord'
const BORDER_RADIUS = 20
const USERNAME = 'mikew'

async function main() {
  console.log(`
<p align="center">
  <a href="https://github.com/${USERNAME}#js-contribution-activity"><img align="center" src=${buildCardUrlStats({
    show_icons: true,
    include_all_commits: true,
  })} /></a>
  <a href="https://github.com/${USERNAME}?tab=repositories"><img align="center" src=${buildCardUrlLanguages({
    layout: 'compact',
    size_weight: 1,
    count_weight: 0,
    exclude_repo:
      'pancake-engine,ss-plex.bundle,plex-nose-example,plex-updater,ss-raspberry,gitlab-runner,brunch-flask,zen-login,brunch-karma,gko',
  })} /></a>
</p>

---

<p align="center">
  ${basicRepoLinkWithCard({ repo: 'transmission-material-ui' })}
  ${basicRepoLinkWithCard({ repo: 'xarcade-xinput' })}
</p>
<p align="center">
  ${basicRepoLinkWithCard({ repo: 'redux-easy-mode' })}
  ${basicRepoLinkWithCard({ repo: 'homelab' })}
</p>
<p align="center">
  ${basicRepoLinkWithCard({ repo: 'brinton-memorial-cookbook' })}
  ${basicRepoLinkWithCard({ repo: 'browser-kde-color-scheme' })}
</p>
<p align="center">
  ${basicRepoLinkWithCard({ repo: 'gzdoom-launcher' })}
  ${basicRepoLinkWithCard({ repo: 'ss-plex.bundle' })}
</p>
  `.trim())

  await writePendingCards()
}

type AnyObject = Record<string, unknown>

function basicRepoLinkWithCard(obj: AnyObject) {
  return `<a href="https://github.com/${USERNAME}/${obj.repo}" target="_blank"><img align="center" src=${buildCardUrlRepo({ repo: obj.repo })} /></a>`
}

function buildCardUrlStats(obj: AnyObject) {
  return queueCard('stats', api, {
    username: USERNAME,
    theme: THEME,
    hide_border: true,
    border_radius: BORDER_RADIUS,
    ...obj,
  })
}

function buildCardUrlLanguages(obj: AnyObject) {
  return queueCard('top-langs', topLangs, {
    theme: THEME,
    border_radius: BORDER_RADIUS,
    hide_border: true,
    username: USERNAME,
    ...obj,
  })
}

function buildCardUrlRepo(obj: AnyObject) {
  return queueCard(`pin-${obj.repo}`, pin, {
    theme: THEME,
    border_radius: BORDER_RADIUS,
    hide_border: true,
    username: USERNAME,
    description_lines_count: 3,
    ...obj,
  })
}

const PROFILE_DIR = 'profile'
const pendingCards: Array<() => Promise<void>> = []

function queueCard(
  name: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (query: any) => Promise<{ content?: string; status?: string; error?: unknown }>,
  options: AnyObject,
) {
  const filePath = `${PROFILE_DIR}/${name}.svg`

  pendingCards.push(async () => {
    const query = Object.fromEntries(
      Object.entries(options)
        .filter(([, value]) => value != null)
        .map(([key, value]) => [key, String(value)]),
    )
    const result = await handler(query)

    if (String(result.status).startsWith('error') || !result.content) {
      throw new Error(
        `Failed to generate ${name}: ${JSON.stringify(result.error ?? result.status)}`,
      )
    }

    await writeFile(filePath, result.content, 'utf8')
  })

  return `./${filePath}`
}

async function writePendingCards() {
  await mkdir(PROFILE_DIR, { recursive: true })

  for (const writeCard of pendingCards) {
    await writeCard()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
