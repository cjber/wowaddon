import { flavors, stripFlavorSuffix } from "./flavors";
import type { Flavor } from "./types";

export function tocSupports(content: string, flavor: Flavor): boolean {
  for (const line of content.split(/\r?\n/)) {
    const match = /^\s*##\s*Interface(?:-([a-z]+))?\s*:\s*(.*)$/i.exec(line);
    if (!match || (match[1] && !flavors[flavor].tokens.includes(match[1].toLowerCase()))) continue;
    if (
      match[2]
        .split(/[\s,]+/)
        .some((value) => /^\d+$/.test(value) && flavors[flavor].interfaces(Number(value)))
    )
      return true;
  }
  return false;
}
export function tocMatchesFolder(filename: string, folder: string): boolean {
  return (
    /\.toc$/i.test(filename) &&
    stripFlavorSuffix(filename.slice(0, -4)).toLowerCase() ===
      stripFlavorSuffix(folder).toLowerCase()
  );
}
// A development build names the release it was built from: `## Version: v1.1.0-dev+3fa2c1d`.
const devBuildVersion = /^(.+)-dev\+[0-9a-f]+$/i;
export function devBuildTag(content: string): string | undefined {
  const version = /^\s*##\s*Version\s*:\s*(.+?)\s*$/im.exec(content)?.[1];
  return version ? devBuildVersion.exec(version)?.[1] : undefined;
}
export function devBuildSha(content: string): string | undefined {
  const version = /^\s*##\s*Version\s*:\s*(.+?)\s*$/im.exec(content)?.[1];
  return version ? /-dev\+([0-9a-f]+)$/i.exec(version)?.[1] : undefined;
}
// The GitHub repository a TOC names in `## X-Website`, as `owner/repo`.
export function tocGithubRepo(content: string): string | undefined {
  const site = /^\s*##\s*X-Website\s*:\s*(.+?)\s*$/im.exec(content)?.[1];
  return site && /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(site)?.[1];
}
// A store release is named after its tag plus the packager's flavor suffix (`v1.1.1-forever` for
// tag `v1.1.1`), and main is linear, so a release whose version is above the dev build's tag
// contains every commit the build was cut from. A tag may mark a pre-release (`v1.2.0-beta.1`),
// which orders below `v1.2.0`; any other word after the number is the suffix.
const releasePattern = /^v?(\d+(?:\.\d+)*)(?:-(alpha|beta|rc)(?:\.?(\d+))?)?(?:-[a-z]+)?$/i;
const prereleaseStages = ["alpha", "beta", "rc"];
function releaseVersion(text: string): { core: number[]; pre: number[] } | undefined {
  const match = releasePattern.exec(text.trim());
  if (!match) return undefined;
  const [, core, stage, number] = match;
  // A final release ranks after every pre-release stage.
  const rank = stage ? prereleaseStages.indexOf(stage.toLowerCase()) : prereleaseStages.length;
  return { core: core.split(".").map(Number), pre: [rank, Number(number ?? 0)] };
}
// Orders two dotted numeric versions part by part, a missing part counting as 0 (`v2` is `2.0.0`).
function compareParts(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}
type Version = NonNullable<ReturnType<typeof releaseVersion>>;
const compareRelease = (a: Version, b: Version) =>
  compareParts(a.core, b.core) || compareParts(a.pre, b.pre);
export function releaseSupersedesDevBuild(releaseVersionText: string, devTag: string): boolean {
  const a = releaseVersion(releaseVersionText);
  const b = releaseVersion(devTag);
  return !!a && !!b && compareRelease(a, b) > 0;
}
// A shared folder keeps the newest TOC version on disk. When either version is not a dotted number
// (some libraries carry none at all), there is no ordering to compare, so the incoming copy wins
// rather than leaving the folder stuck on its first installation.
export function releaseVersionAtLeast(candidate: string, current: string): boolean {
  const a = releaseVersion(candidate);
  const b = releaseVersion(current);
  return !a || !b || compareRelease(a, b) >= 0;
}
export function tocVersion(content: string): string | undefined {
  return /^\s*##\s*Version\s*:\s*(.+?)\s*$/im.exec(content)?.[1];
}
