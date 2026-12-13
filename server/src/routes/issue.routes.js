import { Router } from "express";
import { createComment, getComments } from "../controllers/comment.controller.js";
import { createIssue, createIssueContribution, deleteIssue, getIssue, getIssueActivity, getIssues, updateIssue, verifyContribution } from "../controllers/issue.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/authentication.js";
import { validateObjectIdParams } from "../validators/object-id.js";
import {
  validateCommentBody,
  validateContributionBody,
  validateContributionDecisionBody,
  validateIssueCreateBody,
  validateIssueListQuery,
  validateIssueUpdateBody,
  validatePageQuery,
} from "../validators/platform.validators.js";
import { validateRequest } from "../validators/validate-request.js";

const router = Router();

router.get("/", optionalAuthenticate, validateRequest({ query: validateIssueListQuery }), getIssues);
router.post("/", authenticate, validateRequest({ body: validateIssueCreateBody }), createIssue);
router.get("/:issueId", optionalAuthenticate, validateObjectIdParams("issueId"), getIssue);
router.get("/:issueId/activity", optionalAuthenticate, validateObjectIdParams("issueId"), validateRequest({ query: validatePageQuery }), getIssueActivity);
router.put("/:issueId", authenticate, validateObjectIdParams("issueId"), validateRequest({ body: validateIssueUpdateBody }), updateIssue);
router.delete("/:issueId", authenticate, validateObjectIdParams("issueId"), deleteIssue);
router.get("/:issueId/comments", optionalAuthenticate, validateObjectIdParams("issueId"), validateRequest({ query: validatePageQuery }), getComments);
router.post("/:issueId/comments", authenticate, validateObjectIdParams("issueId"), validateRequest({ body: validateCommentBody }), createComment);
router.post("/:issueId/contributions", authenticate, validateObjectIdParams("issueId"), validateRequest({ body: validateContributionBody }), createIssueContribution);
router.post("/:issueId/verify-contribution", authenticate, validateObjectIdParams("issueId"), validateRequest({ body: validateContributionDecisionBody }), verifyContribution);

export default router;