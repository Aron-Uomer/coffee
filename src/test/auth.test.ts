import { beforeEach, describe, expect, it } from "vitest";

import {
  changePassword,
  completePasswordReset,
  currentUser,
  readProfile,
  recoveryIsOpen,
  requestPasswordReset,
  saveProfile,
  signIn,
  signOut,
  signUp,
} from "@/lib/shop/auth";

const ada = { name: "Ada", email: "Ada@Example.com", password: "flatwhite" };

beforeEach(() => localStorage.clear());

describe("signing up", () => {
  it("signs the new customer straight in", async () => {
    const user = await signUp(ada);
    expect(currentUser()?.id).toBe(user.id);
    expect(user.displayName).toBe("Ada");
  });

  it("stores the email lowercased so case never splits an account", async () => {
    await signUp(ada);
    expect(currentUser()?.email).toBe("ada@example.com");
  });

  it("never keeps the password where it could be read", async () => {
    await signUp(ada);
    expect(JSON.stringify(localStorage)).not.toContain(ada.password);
  });

  it("refuses a second account on the same email", async () => {
    await signUp(ada);
    await expect(signUp({ ...ada, email: "ada@example.com" })).rejects.toThrow(
      /already has an account/,
    );
  });

  it("refuses a password under six characters", async () =>
    await expect(signUp({ ...ada, password: "short" })).rejects.toThrow(/at least 6/));
});

describe("signing in", () => {
  it("accepts the right password, whatever the email's case", async () => {
    await signUp(ada);
    signOut();
    const user = await signIn({ email: "ADA@example.com", password: ada.password });
    expect(user.email).toBe("ada@example.com");
  });

  it("rejects the wrong password", async () => {
    await signUp(ada);
    signOut();
    await expect(signIn({ email: ada.email, password: "cortado" })).rejects.toThrow(/don't match/);
    expect(currentUser()).toBeNull();
  });

  it("says the same thing for an email we have never seen", async () =>
    await expect(signIn({ email: "nobody@example.com", password: ada.password })).rejects.toThrow(
      /don't match/,
    ));
});

describe("signing out", () => {
  it("leaves nobody signed in", async () => {
    await signUp(ada);
    signOut();
    expect(currentUser()).toBeNull();
    expect(readProfile()).toBeNull();
  });
});

describe("the profile", () => {
  it("saves trimmed details against the signed-in account", async () => {
    await signUp(ada);
    saveProfile({ displayName: " Ada L ", phone: " 0700 ", address: " Ember Lane " });
    expect(readProfile()).toMatchObject({
      displayName: "Ada L",
      phone: "0700",
      address: "Ember Lane",
    });
  });

  it("refuses to save with nobody signed in", () =>
    expect(() => saveProfile({ displayName: "x", phone: "", address: "" })).toThrow(/sign in/));
});

describe("resetting a password", () => {
  it("issues a token that then sets the new password", async () => {
    await signUp(ada);
    signOut();
    const { token } = requestPasswordReset(ada.email);
    expect(recoveryIsOpen(token)).toBe(true);
    await completePasswordReset(token, "cortado99");
    signOut();
    await expect(signIn({ email: ada.email, password: "cortado99" })).resolves.toBeTruthy();
  });

  it("will not let one token be used twice", async () => {
    await signUp(ada);
    const { token } = requestPasswordReset(ada.email);
    await completePasswordReset(token, "cortado99");
    expect(recoveryIsOpen(token)).toBe(false);
    await expect(completePasswordReset(token, "another1")).rejects.toThrow(/expired/);
  });

  it("refuses an email we do not have", () =>
    expect(() => requestPasswordReset("nobody@example.com")).toThrow(/don't have an account/));

  it("refuses a made-up token", async () => {
    await signUp(ada);
    await expect(completePasswordReset("made-up", "cortado99")).rejects.toThrow(/expired/);
  });
});

describe("changing a password while signed in", () => {
  it("needs the current one", async () => {
    await signUp(ada);
    await expect(changePassword("wrong", "cortado99")).rejects.toThrow(/isn't right/);
  });

  it("replaces it when the current one is right", async () => {
    await signUp(ada);
    await changePassword(ada.password, "cortado99");
    signOut();
    await expect(signIn({ email: ada.email, password: "cortado99" })).resolves.toBeTruthy();
  });
});
