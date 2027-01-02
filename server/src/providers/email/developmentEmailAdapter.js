import { logger } from "../../utils/logger.js";

export function createDevelopmentEmailAdapter() {
  return {
    async sendVerification({ to }) {
      logger.info("Development verification email accepted", { to });
    },
    async sendPasswordReset({ to }) {
      logger.info("Development password reset email accepted", { to });
    },
    async sendInvitation({ to }) {
      logger.info("Development invitation email accepted", { to });
    },
  };
}
