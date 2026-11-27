class Solution {
    public int[] findMinMax(int[] arr) {
        int[] result = new int[2];
        find(arr, 0, result);
        return result;
    }

    private void find(int[] arr, int index, int[] result) {
        if (index == 0) {
            result[0] = arr[0]; // Minimum
            result[1] = arr[0]; // Maximum
        }

        if (index == arr.length) {
            return;
        }

        if (arr[index] < result[0]) {
            result[0] = arr[index];
        }

        if (arr[index] > result[1]) {
            result[1] = arr[index];
        }

        find(arr, index + 1, result);
    }

public static void main (String args []) {
    int [] arr = {7,2,9,4,1,6};
    Solution s = new Solution();
    int [] ans = s.findMinMax(arr);
    System.out.println(ans[0]);
    System.out.println(ans[1]);
}
}