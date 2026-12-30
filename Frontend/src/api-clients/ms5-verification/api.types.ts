/**
 * This file mirrors contracts/ms5-verification.openapi.yaml (similarity endpoints).
 * Regenerate with openapi-typescript when the frozen contract changes.
 */

export interface paths {
    "/api/similarity/analyze": {
        get?: never;
        put?: never;
        post: {
            requestBody: {
                content: {
                    "application/json": {
                        /** Format: uuid */
                        submissionId: string;
                        /** Format: uuid */
                        challengeId?: string;
                    };
                };
            };
            responses: {
                200: {
                    content: {
                        "application/json": components["schemas"]["SimilarityReport"];
                    };
                };
                400: { content?: never };
                404: { content?: never };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/similarity/{submissionId}": {
        get: {
            parameters: {
                path: { submissionId: string };
            };
            responses: {
                200: {
                    content: {
                        "application/json": components["schemas"]["SimilarityReport"];
                    };
                };
                404: { content?: never };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}

export interface components {
    schemas: {
        SimilarityReport: {
            submissionId?: string;
            challengeId?: string;
            maxSimilarity?: number;
            flagged?: boolean;
            matches?: {
                otherSubmissionId?: string;
                similarity?: number;
            }[];
            analyzedAt?: string;
        };
    };
}
