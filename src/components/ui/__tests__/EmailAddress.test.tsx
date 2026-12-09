import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site";
import { EmailAddress } from "../EmailAddress";

describe("EmailAddress", () => {
  it("renders the official mailto link after mount", () => {
    render(<EmailAddress subject="Fest Query" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute(
      "href",
      `mailto:${siteConfig.contact.email}?subject=Fest%20Query`
    );
    expect(link.textContent).toBe(siteConfig.contact.email);
  });
});
