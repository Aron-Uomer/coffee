import { beforeEach, describe, expect, it } from "vitest";

import {
  adminSignIn,
  adminSignOut,
  changeAdminPassword,
  createFirstAdmin,
  currentAdmin,
  hasAdmin,
} from "@/lib/shop/admin";
import { signUp, currentUser } from "@/lib/shop/auth";
import { KEY } from "@/lib/shop/db";

const setup = () =>
  createFirstAdmin({ name: "Hana", email: "Hana@Ambra.example", password: "roastery-1" });

beforeEach(() => localStorage.clear());

describe("claiming the roastery account", () => {
  it("starts with no admin at all", () => {
    expect(hasAdmin()).toBe(false);
    expect(currentAdmin()).toBeNull();
  });

  it("creates the first one and signs it in", async () => {
    const admin = await setup();
    expect(admin.displayName).toBe("Hana");
    expect(hasAdmin()).toBe(true);
    expect(currentAdmin()?.id).toBe(admin.id);
  });

  it("lower-cases the email so the case typed at sign-in does not matter", async () => {
    await setup();
    adminSignOut();
    const back = await adminSignIn({ email: "HANA@ambra.EXAMPLE", password: "roastery-1" });
    expect(back.email).toBe("hana@ambra.example");
  });

  it("refuses a second claim once there is an admin", async () => {
    await setup();
    await expect(
      createFirstAdmin({ name: "Someone", email: "else@ambra.example", password: "roastery-2" }),
    ).rejects.toThrow(/already has an admin/i);
  });

  it("asks for a longer password than the shop does", async () => {
    await expect(
      createFirstAdmin({ name: "Hana", email: "hana@ambra.example", password: "short" }),
    ).rejects.toThrow(/at least 8/i);
  });

  it("never writes the password down", async () => {
    await setup();
    const stored = localStorage.getItem(KEY.admins) ?? "";
    expect(stored).not.toContain("roastery-1");
    expect(stored).toMatch(/"hash":"[0-9a-f]{64}"/);
  });
});

describe("signing in to the desk", () => {
  it("accepts the right password", async () => {
    await setup();
    adminSignOut();
    expect(currentAdmin()).toBeNull();
    await adminSignIn({ email: "hana@ambra.example", password: "roastery-1" });
    expect(currentAdmin()?.displayName).toBe("Hana");
  });

  it("refuses the wrong one", async () => {
    await setup();
    adminSignOut();
    await expect(
      adminSignIn({ email: "hana@ambra.example", password: "not-it-at-all" }),
    ).rejects.toThrow(/don't match/i);
    expect(currentAdmin()).toBeNull();
  });

  it("says the same thing for an email we do not have", async () => {
    await setup();
    adminSignOut();
    const unknown = await adminSignIn({ email: "nobody@ambra.example", password: "roastery-1" })
      .then(() => null)
      .catch((err: Error) => err.message);
    const wrongPass = await adminSignIn({ email: "hana@ambra.example", password: "wrong-one-1" })
      .then(() => null)
      .catch((err: Error) => err.message);
    expect(unknown).toBe(wrongPass);
  });

  it("records when they last signed in", async () => {
    await setup();
    adminSignOut();
    const back = await adminSignIn({ email: "hana@ambra.example", password: "roastery-1" });
    expect(back.lastSignIn).not.toBeNull();
  });
});

describe("changing the desk password", () => {
  it("needs the current one", async () => {
    await setup();
    await expect(changeAdminPassword("wrong-one-1", "new-password")).rejects.toThrow(
      /isn't right/i,
    );
  });

  it("works with it, and the old one then fails", async () => {
    await setup();
    await changeAdminPassword("roastery-1", "new-password-2");
    adminSignOut();
    await expect(
      adminSignIn({ email: "hana@ambra.example", password: "roastery-1" }),
    ).rejects.toThrow();
    await expect(
      adminSignIn({ email: "hana@ambra.example", password: "new-password-2" }),
    ).resolves.toBeTruthy();
  });
});

describe("the two sides are separate", () => {
  it("a customer signing in is not an admin", async () => {
    await signUp({ name: "Ada", email: "ada@example.com", password: "flatwhite" });
    expect(currentUser()).not.toBeNull();
    expect(currentAdmin()).toBeNull();
  });

  it("an admin signing in is not a customer", async () => {
    await setup();
    expect(currentAdmin()).not.toBeNull();
    expect(currentUser()).toBeNull();
  });

  it("signing out of the desk leaves the shop session alone", async () => {
    await signUp({ name: "Ada", email: "ada@example.com", password: "flatwhite" });
    await setup();
    adminSignOut();
    expect(currentAdmin()).toBeNull();
    expect(currentUser()?.displayName).toBe("Ada");
  });

  it("drops a session whose account has gone", async () => {
    await setup();
    localStorage.removeItem(KEY.admins);
    expect(currentAdmin()).toBeNull();
    expect(localStorage.getItem(KEY.adminSession)).toBeNull();
  });
});
