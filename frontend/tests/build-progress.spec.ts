import { test, expect } from "./fixtures";
import { randomUUID } from "node:crypto";
import { advanceBuildProgress } from "../../shared/build-progress";
import { exampleProject, projectServer } from "./project-fixtures";

test("build milestones follow events and reset later steps on a new pass", () => {
  const now = "2026-12-04T12:00:00Z";
  let progress = advanceBuildProgress(undefined, "Preparing implementation references for the approved features…", now);
  progress = advanceBuildProgress(progress, "Implementing app module 1 of 6…", now);
  progress = advanceBuildProgress(progress, "Building the APK and running tests…", now);
  progress = advanceBuildProgress(progress, "Testing your app on Android…", now);
  expect(progress).toEqual({ stage: "check", completed: ["prepare", "create", "build"], lastActivityAt: now });
  progress = advanceBuildProgress(progress, "Correcting app implementation checks…", now);
  expect(progress?.stage).toBe("create");
  expect(progress?.completed).toEqual(["prepare"]);
  expect(advanceBuildProgress(progress, "Private internal output", now)).toEqual(progress);
  // Resuming at a later stage must not invent completed milestones.
  expect(advanceBuildProgress(undefined, "Testing your app on Android…", now)?.completed).toEqual([]);
});

test("build progress survives reload, stays natural, and ends when the app is ready", async ({ page }) => {
  const server = await projectServer();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let report!: (phase: string) => Promise<void>;
  const runner = server.options.build!;
  server.options.build = async input => {
    report = input.progress;
    await report("Preparing implementation references for the approved features…");
    await report("Implementing app module 1 of 6…");
    await gate;
    return runner(input);
  };
  try {
    const project = await exampleProject(server);
    const job = await server.service.build(project.id, { requestKey: randomUUID(), expectedVersion: project.version, revision: project.currentDesignRevision! });
    await expect.poll(async () => (await server.service.job(job.id)).buildProgress?.stage).toBe("create");
    let queued = true;
    for (const pattern of ["**/api/status", "**/api/projects", "**/api/projects/**", "**/api/jobs/**"]) await page.route(pattern, async route => {
      const req = route.request(), url = new URL(req.url());
      const response = await page.request.fetch(server.address + url.pathname + url.search, { method: req.method(), headers: { "Content-Type": "application/json", Origin: server.address }, data: req.postData() || undefined });
      if (queued && url.pathname === `/api/jobs/${job.id}`) return route.fulfill({ json: { ...await response.json(), status: "queued", buildProgress: undefined } });
      await route.fulfill({ response });
    });
    await page.clock.install();
    await page.goto(`/?project=${project.id}`);
    const progress = page.getByRole("region", { name: "Build progress" });
    await expect(progress.getByText("Your app is queued…", { exact: true })).toBeVisible();
    await expect(progress.locator('[aria-current="step"]')).toHaveCount(0);
    queued = false;
    await page.reload();
    await expect(progress.getByText("Creating your app…", { exact: true })).toBeVisible();
    await expect(progress.getByRole("listitem").filter({ hasText: "Prepare" })).toHaveClass("is-complete");
    await page.clock.fastForward(120000);
    await expect(progress.getByText(/Elapsed: 2 min/)).toBeVisible();
    await expect(progress.getByText("Creating your app…", { exact: true })).toBeVisible();
    await expect(progress).not.toContainText(/module|correcting|retrying|of 6|%/i);
    await report("Building the APK and running tests…");
    await page.reload();
    await expect(progress.getByText("Building your Android app…", { exact: true })).toBeVisible();
    await expect(progress.getByRole("listitem").filter({ hasText: "Create" })).toHaveClass("is-complete");
    await report("Testing your app on Android…");
    await page.clock.fastForward(1500);
    await expect(progress.getByText("Checking your app…", { exact: true })).toBeVisible();
    await report("Applying app corrections 2 of 6…");
    await page.clock.fastForward(1500);
    await expect(progress.getByText("Creating your app…", { exact: true })).toBeVisible();
    await expect(progress.getByRole("listitem").filter({ hasText: "Build" })).not.toHaveClass("is-complete");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "/tmp/appkin-build-progress-desktop.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await progress.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: "/tmp/appkin-build-progress-mobile.png", fullPage: true });
    release();
    await server.service.idle();
    await page.clock.fastForward(1500);
    await expect(progress).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Download Android app" })).toBeVisible();
  } finally {
    release();
    await page.unrouteAll({ behavior: "wait" }).catch(() => undefined);
    await server.close();
  }
});
