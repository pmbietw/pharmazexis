'use server';
/**
 * @fileOverview A Genkit flow for generating compelling product marketing descriptions.
 *
 * - generateProductMarketingDescription - A function that handles the product marketing description generation process.
 * - ProductMarketingDescriptionGeneratorInput - The input type for the generateProductMarketingDescription function.
 * - ProductMarketingDescriptionGeneratorOutput - The return type for the generateProductMarketingDescription function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ProductMarketingDescriptionGeneratorInputSchema = z.object({
  formulaName: z.string().describe('The name of the product formula, e.g., "Paracetamol 500mg".'),
  keyFeatures: z.string().describe('Key features or benefits of the product, e.g., "Fast-acting pain relief, fever reduction, gentle on stomach".'),
  targetAudience: z.string().describe('The intended target audience for the product, e.g., "Adults and children over 12 suffering from mild to moderate pain or fever".'),
});
export type ProductMarketingDescriptionGeneratorInput = z.infer<
  typeof ProductMarketingDescriptionGeneratorInputSchema
>;

const ProductMarketingDescriptionGeneratorOutputSchema = z.object({
  marketingDescription: z.string().describe('A compelling marketing description for the product.'),
});
export type ProductMarketingDescriptionGeneratorOutput = z.infer<
  typeof ProductMarketingDescriptionGeneratorOutputSchema
>;

export async function generateProductMarketingDescription(
  input: ProductMarketingDescriptionGeneratorInput
): Promise<ProductMarketingDescriptionGeneratorOutput> {
  return productMarketingDescriptionGeneratorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'productMarketingDescriptionGeneratorPrompt',
  input: {schema: ProductMarketingDescriptionGeneratorInputSchema},
  output: {schema: ProductMarketingDescriptionGeneratorOutputSchema},
  prompt: `You are an expert marketing copywriter specializing in pharmaceutical and health products.
Your task is to generate a compelling and concise marketing description for a product based on the provided details.
Focus on highlighting the benefits for the target audience and the unique selling points.

Product Formula Name: {{{formulaName}}}
Key Features: {{{keyFeatures}}}
Target Audience: {{{targetAudience}}}

Generate a marketing description that is engaging, informative, and persuasive, aiming to resonate with the specified target audience.`,
});

const productMarketingDescriptionGeneratorFlow = ai.defineFlow(
  {
    name: 'productMarketingDescriptionGeneratorFlow',
    inputSchema: ProductMarketingDescriptionGeneratorInputSchema,
    outputSchema: ProductMarketingDescriptionGeneratorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
