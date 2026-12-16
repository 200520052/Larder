import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { CookLogEntry, Recipe, ShoppingListItem } from '../types/recipe';

export function toValidDocId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return cleaned || `item-${Date.now()}`;
}

export function subscribeSavedRecipes(
  uid: string,
  onData: (recipes: Recipe[]) => void,
  onErr?: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/savedRecipes`;
  const q = query(
    collection(db, 'users', uid, 'savedRecipes'),
    where('ownerId', '==', uid),
    orderBy('savedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Recipe[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.recipeId || d.id),
          title: String(data.title || ''),
          summary: String(data.summary || ''),
          prepMinutes: Number(data.prepMinutes || 0),
          cookMinutes: Number(data.cookMinutes || 0),
          servings: Number(data.servings || 2),
          method: String(data.method || 'Skillet'),
          usedLeftoversCount: Number(data.usedLeftoversCount || 0),
          usedLeftovers: Array.isArray(data.usedLeftovers) ? data.usedLeftovers : [],
          ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
          steps: Array.isArray(data.steps) ? data.steps : [],
          wasteSavingTip: String(data.wasteSavingTip || ''),
          storageNote: String(data.storageNote || ''),
        };
      });
      onData(list);
    },
    (error) => {
      if (onErr) onErr(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveRecipeToCloud(uid: string, recipe: Recipe): Promise<string> {
  const recipeId = toValidDocId(recipe.id || recipe.title);
  const path = `users/${uid}/savedRecipes/${recipeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedRecipes', recipeId), {
      recipeId,
      ownerId: uid,
      title: recipe.title.slice(0, 160),
      summary: recipe.summary.slice(0, 600),
      prepMinutes: Math.max(0, Math.min(600, Math.round(recipe.prepMinutes))),
      cookMinutes: Math.max(0, Math.min(600, Math.round(recipe.cookMinutes))),
      servings: Math.max(1, Math.min(24, Math.round(recipe.servings))),
      method: (recipe.method || 'Skillet').slice(0, 80),
      usedLeftoversCount: Math.max(0, Math.min(50, Math.round(recipe.usedLeftoversCount))),
      usedLeftovers: (recipe.usedLeftovers || []).slice(0, 30).map((s) => String(s).slice(0, 80)),
      ingredients: (recipe.ingredients || []).slice(0, 50),
      steps: (recipe.steps || []).slice(0, 30),
      wasteSavingTip: (recipe.wasteSavingTip || '').slice(0, 600),
      storageNote: (recipe.storageNote || '').slice(0, 600),
      savedAt: serverTimestamp(),
    });
    return recipeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeRecipeFromCloud(uid: string, recipeId: string): Promise<void> {
  const validId = toValidDocId(recipeId);
  const path = `users/${uid}/savedRecipes/${validId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedRecipes', validId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCookLogs(uid: string): Promise<CookLogEntry[]> {
  const path = `users/${uid}/cookLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'cookLogs'),
      where('ownerId', '==', uid),
      orderBy('cookedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.cookedAt?.toMillis ? data.cookedAt.toMillis() : Date.now();
      return {
        logId: String(data.logId || d.id),
        recipeTitle: String(data.recipeTitle || ''),
        leftoversUsedCount: Number(data.leftoversUsedCount || 1),
        estimatedGramsSaved: Number(data.estimatedGramsSaved || 0),
        estimatedDollarsSaved: Number(data.estimatedDollarsSaved || 0),
        cookedAtMs: ts,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addCookLogToCloud(
  uid: string,
  entry: Omit<CookLogEntry, 'logId' | 'cookedAtMs'>
): Promise<CookLogEntry> {
  const logId = `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/cookLogs/${logId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cookLogs', logId), {
      logId,
      ownerId: uid,
      recipeTitle: entry.recipeTitle.slice(0, 160),
      leftoversUsedCount: Math.max(1, Math.min(50, Math.round(entry.leftoversUsedCount))),
      estimatedGramsSaved: Math.max(10, Math.min(10000, Math.round(entry.estimatedGramsSaved))),
      estimatedDollarsSaved: Math.max(0, Math.min(500, Number(entry.estimatedDollarsSaved.toFixed(2)))),
      cookedAt: serverTimestamp(),
    });
    return {
      logId,
      ...entry,
      cookedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeShoppingList(
  uid: string,
  onData: (items: ShoppingListItem[]) => void
): Unsubscribe {
  const path = `users/${uid}/shoppingList`;
  const q = query(
    collection(db, 'users', uid, 'shoppingList'),
    where('ownerId', '==', uid),
    orderBy('addedAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ShoppingListItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          itemId: String(data.itemId || d.id),
          item: String(data.item || ''),
          amount: String(data.amount || ''),
          recipeTitle: String(data.recipeTitle || ''),
          checked: Boolean(data.checked),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addShoppingItemToCloud(
  uid: string,
  item: string,
  amount: string,
  recipeTitle: string
): Promise<ShoppingListItem> {
  const itemId = `${toValidDocId(item)}-${Date.now().toString(36)}`;
  const path = `users/${uid}/shoppingList/${itemId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'shoppingList', itemId), {
      itemId,
      ownerId: uid,
      item: item.slice(0, 160),
      amount: amount.slice(0, 80),
      recipeTitle: recipeTitle.slice(0, 160),
      checked: false,
      addedAt: serverTimestamp(),
    });
    return { itemId, item, amount, recipeTitle, checked: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleShoppingItemInCloud(
  uid: string,
  itemId: string,
  checked: boolean
): Promise<void> {
  const validId = toValidDocId(itemId);
  const path = `users/${uid}/shoppingList/${validId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'shoppingList', validId), { checked });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeShoppingItemFromCloud(uid: string, itemId: string): Promise<void> {
  const validId = toValidDocId(itemId);
  const path = `users/${uid}/shoppingList/${validId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'shoppingList', validId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishSharedRecipe(
  uid: string,
  authorName: string,
  recipe: Recipe
): Promise<string> {
  const shareId = `${toValidDocId(recipe.title).slice(0, 40)}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `sharedRecipes/${shareId}`;
  try {
    await setDoc(doc(db, 'sharedRecipes', shareId), {
      shareId,
      ownerId: uid,
      authorName: (authorName || 'Home Cook').slice(0, 80),
      title: recipe.title.slice(0, 160),
      summary: recipe.summary.slice(0, 600),
      prepMinutes: Math.max(0, Math.min(600, Math.round(recipe.prepMinutes))),
      cookMinutes: Math.max(0, Math.min(600, Math.round(recipe.cookMinutes))),
      servings: Math.max(1, Math.min(24, Math.round(recipe.servings))),
      method: (recipe.method || 'Skillet').slice(0, 80),
      usedLeftoversCount: Math.max(0, Math.min(50, Math.round(recipe.usedLeftoversCount))),
      usedLeftovers: (recipe.usedLeftovers || []).slice(0, 30).map((s) => String(s).slice(0, 80)),
      ingredients: (recipe.ingredients || []).slice(0, 50),
      steps: (recipe.steps || []).slice(0, 30),
      wasteSavingTip: (recipe.wasteSavingTip || '').slice(0, 600),
      storageNote: (recipe.storageNote || '').slice(0, 600),
      createdAt: serverTimestamp(),
    });
    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSharedRecipe(
  shareId: string
): Promise<{ recipe: Recipe; authorName: string } | null> {
  const validId = toValidDocId(shareId);
  const path = `sharedRecipes/${validId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedRecipes', validId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      authorName: String(data.authorName || 'Home Cook'),
      recipe: {
        id: String(data.shareId || snap.id),
        title: String(data.title || ''),
        summary: String(data.summary || ''),
        prepMinutes: Number(data.prepMinutes || 0),
        cookMinutes: Number(data.cookMinutes || 0),
        servings: Number(data.servings || 2),
        method: String(data.method || 'Skillet'),
        usedLeftoversCount: Number(data.usedLeftoversCount || 0),
        usedLeftovers: Array.isArray(data.usedLeftovers) ? data.usedLeftovers : [],
        ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
        steps: Array.isArray(data.steps) ? data.steps : [],
        wasteSavingTip: String(data.wasteSavingTip || ''),
        storageNote: String(data.storageNote || ''),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
