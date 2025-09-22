import { LUCKY_PARAMS } from "@/constants";
import { PokeAPIResponse, Pokemon, SpeciesResponse, LuckyParamValue } from "@/types";
 
// APIのエンドポイント
const BASE_URL = "https://pokeapi.co/api/v2";
 
// ポケモンの基本情報を取得する
async function fetchPokemonData(id: number): Promise<PokeAPIResponse> {
  const response = await fetch(`${BASE_URL}/pokemon/${id}`);
  if (!response.ok) throw new Error("Failed to fetch Pokemon data");
  return response.json();
}

// ポケモンの詳細情報を取得する
async function fetchSpeciesData(id: number): Promise<SpeciesResponse> {
  const response = await fetch(`${BASE_URL}/pokemon-species/${id}`);
  if (!response.ok) throw new Error("Failed to fetch Pokemon species data");
  return response.json();
}

// 配列から日本語テキストを見つける
const findJapaneseText = <T extends { language: { name: string } }>(
    textArray: T[],
    targetProperty: keyof T
  ): string => {
    return (
      (textArray.find((item) => item.language.name === "ja")
      ?.[targetProperty] as string) || ""
    );
  };
   
  // ポケモンの詳細文の整形
  export const formatFlavorText = (text: string): string => {
    return (
      text
        // 「。」+改行 の場合は改行のみを削除し、それ以外の改行は「、」に変換
        .replace(/。\n/g, "。")
        .replace(/\n/g, "、")
        // 全角スペースを削除
        .replace(/[　]/g, "")
        // 文末が「。」で終わってない場合は追加
        .replace(/([^。])$/, "$1。")
    );
  };

  // メインの取得関数
export async function getPokemon(id: number): Promise<Pokemon> {
    try {
      const [pokemonResponse, speciesResponse] = await Promise.all([
        fetchPokemonData(id),
        fetchSpeciesData(id),
      ]);
   
      // ポケモンの能力値を運勢に変換
      const stats = pokemonResponse.stats.reduce(
        (acc, stat) => {
          const mappedStat = LUCKY_PARAMS[stat.stat.name];
          if (mappedStat) {
            acc[mappedStat] = stat.base_stat;
          }
          return acc;
        },
        Object.fromEntries(Object.values(LUCKY_PARAMS).map(key => [key, 0])) as Record<LuckyParamValue, number>
      );
        //       // 1. LUCKY_PARAMSから値を取得
        // const paramValues = Object.values(LUCKY_PARAMS);
        // // → ["健康運（体力）", "仕事運（目標達成）", ...]

        // // 2. キー・値ペアの配列を作成
        // const entries = paramValues.map(key => [key, 0]);
        // // → [["健康運（体力）", 0], ["仕事運（目標達成）", 0], ...]

        // // 3. オブジェクトに変換（any型になる）
        // const tempObj = Object.fromEntries(entries);
        // // → { "健康運（体力）": 0, "仕事運（目標達成）": 0, ... }

        // // 4. 型アサーションで具体化
        // const stats = tempObj as Record<LuckyParamValue, number>;
        // // → 型安全なオブジェクトが完成
   
      const japaneseFlavorText = formatFlavorText(
        findJapaneseText(speciesResponse.flavor_text_entries, "flavor_text") || ""
// speciesResponse.flavor_text_entries（フレーバーテキストの配列）から日本語のエントリーを検索
// 見つかったエントリーの flavor_text プロパティの値を取得
      );
   
      return {
        id: pokemonResponse.id,
        name: pokemonResponse.name,
        nameJa: findJapaneseText(speciesResponse.names, "name"),
        stats,
        imageUrl: pokemonResponse.sprites.other["official-artwork"].front_default,
        type: pokemonResponse.types.map((type) => type.type.name),
        flavorText: japaneseFlavorText,
      };
    } catch (error) {
      throw new Error(`Failed to fetch Pokemon: ${error}`);
    }
  }