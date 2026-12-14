import { Text } from "react-native";

/**
 * Texte dont les passages entourés de **doubles astérisques** (choisis par l'IA)
 * sont mis en avant : couleur d'accent, graisse plus forte. Les marqueurs ne s'affichent jamais.
 */
export function HighlightedText({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <Text key={index} className="font-semibold text-accent">
            {part}
          </Text>
        ) : (
          <Text key={index}>{part.replace(/\*+/g, "")}</Text>
        ),
      )}
    </>
  );
}
